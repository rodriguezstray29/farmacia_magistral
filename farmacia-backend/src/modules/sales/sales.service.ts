import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { dbQuery, getDbDialect } from '../../common/db/db-dialect.js';
import { Sale } from './entities/sale.entity.js';
import { SaleDetail } from './entities/sale-detail.entity.js';
import { Order } from '../orders/entities/order.entity.js';
import { OrderDetail } from '../orders/entities/order-detail.entity.js';
import { Reservation } from '../orders/entities/reservation.entity.js';
import { Batch } from '../inventory/entities/batch.entity.js';
import { StockMovement } from '../inventory/entities/stock-movement.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { PointsTransaction } from '../promotions/entities/points-transaction.entity.js';
import { Payment } from '../payments/entities/payment.entity.js';
import { DeliveryAssignment } from '../delivery/entities/delivery-assignment.entity.js';

@Injectable()
export class SalesService {
  private readonly dbDialect;

  constructor(
    @InjectRepository(Sale) private readonly saleRepo: Repository<Sale>,
    @InjectRepository(SaleDetail) private readonly detailRepo: Repository<SaleDetail>,
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderDetail) private readonly orderDetailRepo: Repository<OrderDetail>,
    @InjectRepository(Reservation) private readonly reservationRepo: Repository<Reservation>,
    @InjectRepository(Batch) private readonly batchRepo: Repository<Batch>,
    @InjectRepository(StockMovement) private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(Customer) private readonly customerRepo: Repository<Customer>,
    @InjectRepository(PointsTransaction) private readonly pointsRepo: Repository<PointsTransaction>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  async createFromOrder(orderId: number, usuarioId?: number) {
    return this.dataSource.transaction(async (manager) => {
      const existing = await manager.findOne(Sale, { where: { pedido_id: orderId }, lock: { mode: 'pessimistic_write' } });
      if (existing) throw new BadRequestException('Ya existe una venta para este pedido');
      const order = await manager.findOne(Order, { where: { id: orderId }, lock: { mode: 'pessimistic_write' } });
      if (!order) throw new NotFoundException('Pedido no encontrado');
      if (order.estado === 'CANCELADO' || order.estado === 'VENCIDO') {
        throw new BadRequestException('No se puede crear una venta para un pedido cancelado o vencido');
      }

      // El cliente debe haber recibido sus productos antes de concretar la venta.
      if (order.tipo_entrega === 'RETIRO_SUCURSAL') {
        if (order.estado !== 'ENTREGADO') {
          throw new BadRequestException('No se puede generar la venta: el pedido de retiro en sucursal aún no está marcado como ENTREGADO');
        }
      } else if (order.tipo_entrega === 'DELIVERY') {
        const deliveredAssignment = await manager.findOne(DeliveryAssignment, {
          where: { pedido_id: orderId, estado: 'ENTREGADO' as any },
        });
        if (!deliveredAssignment) {
          throw new BadRequestException('No se puede generar la venta: la entrega a domicilio aún no está registrada como ENTREGADO');
        }
        // Si además el pedido ya fue marcado como ENTREGADO, mejor; no se bloquea por consistencia.
      } else {
        throw new BadRequestException('Tipo de entrega del pedido no válido para generar venta');
      }

      // Debe existir pago confirmado que cubra el total correspondiente.
      const confirmedPayments = await manager.find(Payment, {
        where: { pedido_id: orderId, estado: In(['CONFIRMADO', 'REEMBOLSO_PARCIAL']) },
      });
      const confirmedTotal = confirmedPayments.reduce((sum, p) => sum + Number(p.monto), 0);
      if (confirmedTotal + 0.0001 < Number(order.total)) {
        throw new BadRequestException('No se puede generar la venta: no existe un pago confirmado que cubra el total del pedido');
      }

      const reservations = await manager.find(Reservation, {
        where: { pedido_id: orderId, estado: 'ACTIVA' },
        lock: { mode: 'pessimistic_write' },
      });
      if (reservations.length === 0) throw new BadRequestException('No hay reservas vǭlidas');
      const now = new Date();
      for (const r of reservations) {
        if (r.fecha_expiracion && r.fecha_expiracion < now) {
          throw new BadRequestException('Existen reservas vencidas; libǸrelas antes de confirmar la venta');
        }
      }

      const sale = manager.create(Sale, {
        pedido_id: orderId,
        cliente_id: order.cliente_id,
        sucursal_id: order.sucursal_id,
        usuario_id: usuarioId ?? null,
        origen: 'PEDIDO_WEB',
        subtotal: order.subtotal,
        descuento: order.descuento,
        total: order.total,
        estado: 'COMPLETADA',
      });
      const savedSale = await manager.save(sale);

      for (const r of reservations) {
        const batch = await manager.findOne(Batch, { where: { id: r.lote_id } });
        if (!batch) throw new NotFoundException('Lote no encontrado');
        const od = await manager.findOne(OrderDetail, { where: { id: r.detalle_pedido_id } });
        const price = od ? Number(od.precio_unitario) : 0;
        const sd = manager.create(SaleDetail, {
          venta_id: savedSale.id,
          producto_id: batch.producto_id,
          lote_id: r.lote_id,
          cantidad: r.cantidad,
          precio_unitario: price.toFixed(2),
          descuento_unitario: '0.00',
          subtotal: (price * r.cantidad).toFixed(2),
        });
        await manager.save(sd);

        r.estado = 'CONSUMIDA';
        await manager.save(r);

        const movement = manager.create(StockMovement, {
          sucursal_id: order.sucursal_id,
          producto_id: batch.producto_id,
          lote_id: r.lote_id,
          usuario_id: usuarioId ?? null,
          tipo: 'SALIDA_VENTA',
          cantidad: r.cantidad,
          referencia_tipo: 'VENTA',
          referencia_id: savedSale.id,
          motivo: 'Venta confirmada',
        });
        await manager.save(movement);
      }

      // credit points using config (no hardcoded minimum)
      const total = Number(order.total);
      const cfgRows: any[] = await dbQuery(
        manager,
        this.dbDialect,
        "SELECT clave, valor FROM configuracion_sistema WHERE clave IN ('PUNTOS_POR_BOLIVIANO','PUNTOS_MINIMO_COMPRA')",
      );
      const cfg = new Map<string, string>(cfgRows.map((r: any) => [String(r.clave), String(r.valor)]));
      const ptsPerBob = Number(cfg.get('PUNTOS_POR_BOLIVIANO') ?? 1);
      const minCompra = Number(cfg.get('PUNTOS_MINIMO_COMPRA') ?? 0);
      if (Number.isFinite(total) && Number.isFinite(ptsPerBob) && Number.isFinite(minCompra) && total >= minCompra) {
        const points = Math.floor(total * ptsPerBob);
        const exists = await manager.findOne(PointsTransaction, { where: { venta_id: savedSale.id, tipo: 'ACUMULACION' } });
        if (!exists && points > 0) {
          const c = await manager.findOne(Customer, { where: { id: order.cliente_id }, lock: { mode: 'pessimistic_write' } });
          if (c) {
            c.puntos_disponibles += points;
            c.puntos_acumulados += points;
            await manager.save(c);
            await manager.save(manager.create(PointsTransaction, {
              cliente_id: order.cliente_id,
              venta_id: savedSale.id,
              tipo: 'ACUMULACION',
              puntos: points,
              descripcion: 'Acumulaci��n por venta',
            }));
          }
        }
      }

      return savedSale;
    });
  }

  async findAll() { return this.saleRepo.find({ order: { fecha_venta: 'DESC' } }); }
  async findOne(id: number) {
    const s = await this.saleRepo.findOne({ where: { id } });
    if (!s) throw new NotFoundException('Venta no encontrada');
    return s;
  }
  async findByCustomer(clienteId: number) { return this.saleRepo.find({ where: { cliente_id: clienteId } }); }
  async findDetails(ventaId: number) { return this.detailRepo.find({ where: { venta_id: ventaId } }); }
}
