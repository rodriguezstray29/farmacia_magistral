import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { dbQuery, getDbDialect } from '../../common/db/db-dialect.js';
import { Payment } from './entities/payment.entity.js';
import { PaymentEvent } from './entities/payment-event.entity.js';
import { Refund } from './entities/refund.entity.js';
import { Sale } from '../sales/entities/sale.entity.js';
import { Order } from '../orders/entities/order.entity.js';
import { CreatePaymentDto, CreateRefundDto } from './dto/payment.dto.js';

@Injectable()
export class PaymentsService {
  private readonly dbDialect;

  constructor(
    @InjectRepository(Payment) private readonly paymentRepo: Repository<Payment>,
    @InjectRepository(PaymentEvent) private readonly eventRepo: Repository<PaymentEvent>,
    @InjectRepository(Refund) private readonly refundRepo: Repository<Refund>,
    @InjectRepository(Sale) private readonly saleRepo: Repository<Sale>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  async saleBelongsToCustomer(ventaId: number, clienteId: number) {
    const s = await this.saleRepo.findOne({ where: { id: ventaId } });
    return !!s && s.cliente_id === clienteId;
  }

  private async getConfirmedTotal(manager: any, ventaId: number, excludePaymentId?: number) {
    const payments = await manager.find(Payment, { where: { venta_id: ventaId, estado: In(['CONFIRMADO', 'REEMBOLSO_PARCIAL']) } });
    return payments
      .filter((p: Payment) => (excludePaymentId ? p.id !== excludePaymentId : true))
      .reduce((sum: number, p: Payment) => sum + Number(p.monto), 0);
  }

  private async getConfirmedTotalForOrder(manager: any, pedidoId: number, excludePaymentId?: number) {
    const payments = await manager.find(Payment, { where: { pedido_id: pedidoId, estado: In(['CONFIRMADO', 'REEMBOLSO_PARCIAL']) } });
    return payments
      .filter((p: Payment) => (excludePaymentId ? p.id !== excludePaymentId : true))
      .reduce((sum: number, p: Payment) => sum + Number(p.monto), 0);
  }

  private async ensureOrderAllowsPayment(manager: any, order: Order, estadoPago: string) {
    if (order.estado === 'CANCELADO' || order.estado === 'VENCIDO') {
      throw new BadRequestException('No se pueden registrar ni confirmar pagos para un pedido cancelado o vencido');
    }

    if (estadoPago === 'CONFIRMADO') {
      // Respeta el momento de pago configurado en el pedido.
      if (order.momento_pago === 'AL_RETIRAR' || order.momento_pago === 'AL_RECIBIR') {
        const deliveredByOrder = order.estado === 'ENTREGADO';
        let deliveredByDelivery = false;
        if (!deliveredByOrder && order.momento_pago === 'AL_RECIBIR' && order.tipo_entrega === 'DELIVERY') {
          const rows: any[] = await dbQuery(
            manager,
            this.dbDialect,
            "SELECT id FROM asignaciones_entrega WHERE pedido_id = ? AND estado = 'ENTREGADO' LIMIT 1",
            [order.id],
          );
          deliveredByDelivery = Array.isArray(rows) && rows.length > 0;
        }
        if (!deliveredByOrder && !deliveredByDelivery) {
          throw new BadRequestException('El pago solo puede confirmarse cuando el pedido/entrega fue recibido (según el momento de pago)');
        }
      }
      // AL_PEDIR: se permite confirmar antes de la entrega (ej. QR verificado antes de preparar/enviar).
    }
  }

  async create(dto: CreatePaymentDto) {
    if (dto.monto <= 0) throw new BadRequestException('Monto invǭlido');
    if (!dto.venta_id && !dto.pedido_id) throw new BadRequestException('Debe indicar venta_id o pedido_id');

    return this.dataSource.transaction(async (manager) => {
      let sale: Sale | null = null;
      let order: Order | null = null;
      if (dto.venta_id) {
        sale = await manager.findOne(Sale, { where: { id: dto.venta_id }, lock: { mode: 'pessimistic_write' } });
        if (!sale) throw new NotFoundException('Venta no encontrada');
      }
      if (dto.pedido_id) {
        order = await manager.findOne(Order, { where: { id: dto.pedido_id }, lock: { mode: 'pessimistic_write' } });
        if (!order) throw new NotFoundException('Pedido no encontrado');
        if (sale && sale.pedido_id && sale.pedido_id !== dto.pedido_id) {
          throw new BadRequestException('El pedido no corresponde a la venta');
        }
      } else if (sale?.pedido_id) {
        order = await manager.findOne(Order, { where: { id: sale.pedido_id }, lock: { mode: 'pessimistic_write' } });
      }

      const estado = dto.estado ?? 'PENDIENTE';
      if (order) {
        await this.ensureOrderAllowsPayment(manager, order, estado);
      }

      if (estado === 'CONFIRMADO' && sale) {
        const confirmed = await this.getConfirmedTotal(manager, sale.id);
        const next = confirmed + Number(dto.monto);
        if (next > Number(sale.total) + 0.0001) {
          throw new BadRequestException('El pago excede el total de la venta');
        }
      }
      if (estado === 'CONFIRMADO' && order) {
        const confirmed = await this.getConfirmedTotalForOrder(manager, order.id);
        const next = confirmed + Number(dto.monto);
        if (next > Number(order.total) + 0.0001) {
          throw new BadRequestException('El pago excede el total del pedido');
        }
      }

      const p = manager.create(Payment, {
        venta_id: dto.venta_id ?? null,
        pedido_id: dto.pedido_id ?? null,
        metodo: dto.metodo,
        monto: Number(dto.monto).toFixed(2),
        estado,
        referencia_externa: dto.referencia_externa ?? null,
        fecha_pago: estado === 'CONFIRMADO' ? (dto.fecha_pago ? new Date(dto.fecha_pago) : new Date()) : (dto.fecha_pago ? new Date(dto.fecha_pago) : null),
      });
      const saved = await manager.save(p);
      await manager.save(manager.create(PaymentEvent, {
        pago_id: saved.id,
        tipo: estado === 'CONFIRMADO' ? 'CONFIRMADO' : 'CREADO',
        monto: saved.monto,
        referencia_externa: saved.referencia_externa ?? null,
        detalle: estado === 'CONFIRMADO' ? 'Pago creado y confirmado' : 'Pago creado',
      }));
      return saved;
    });
  }

  async findAll() { return this.paymentRepo.find({ order: { fecha_creacion: 'DESC' } }); }
  async findBySale(ventaId: number) { return this.paymentRepo.find({ where: { venta_id: ventaId }, order: { fecha_creacion: 'DESC' } }); }
  async findOne(id: number) {
    const p = await this.paymentRepo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Pago no encontrado');
    return p;
  }

  private readonly transitions: Record<string, string[]> = {
    PENDIENTE: ['CONFIRMADO', 'RECHAZADO'],
    CONFIRMADO: ['REEMBOLSO_PARCIAL', 'REEMBOLSADO'],
    RECHAZADO: [],
    REEMBOLSO_PARCIAL: ['REEMBOLSADO'],
    REEMBOLSADO: [],
  };

  async updateState(id: number, estado: string) {
    return this.dataSource.transaction(async (manager) => {
      const p = await manager.findOne(Payment, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!p) throw new NotFoundException('Pago no encontrado');
      if (!this.transitions[p.estado]?.includes(estado)) {
        throw new BadRequestException(`Transici��n invǭlida de ${p.estado} a ${estado}`);
      }

      let sale: Sale | null = null;
      let order: Order | null = null;
      if (p.venta_id) {
        sale = await manager.findOne(Sale, { where: { id: p.venta_id }, lock: { mode: 'pessimistic_write' } });
        if (!sale) throw new NotFoundException('Venta no encontrada');
      }
      if (p.pedido_id) {
        order = await manager.findOne(Order, { where: { id: p.pedido_id }, lock: { mode: 'pessimistic_write' } });
        if (!order) throw new NotFoundException('Pedido no encontrado');
      } else if (sale?.pedido_id) {
        order = await manager.findOne(Order, { where: { id: sale.pedido_id }, lock: { mode: 'pessimistic_write' } });
      }

      if (estado === 'CONFIRMADO' && order) {
        await this.ensureOrderAllowsPayment(manager, order, estado);
      }

      if (estado === 'CONFIRMADO' && sale) {
        const confirmed = await this.getConfirmedTotal(manager, sale.id, p.id);
        const next = confirmed + Number(p.monto);
        if (next > Number(sale.total) + 0.0001) {
          throw new BadRequestException('El pago excede el total de la venta');
        }
      }
      if (estado === 'CONFIRMADO' && order) {
        const confirmed = await this.getConfirmedTotalForOrder(manager, order.id, p.id);
        const next = confirmed + Number(p.monto);
        if (next > Number(order.total) + 0.0001) {
          throw new BadRequestException('El pago excede el total del pedido');
        }
      }

      p.estado = estado;
      if (estado === 'CONFIRMADO') p.fecha_pago = p.fecha_pago ?? new Date();
      await manager.save(p);
      await manager.save(manager.create(PaymentEvent, {
        pago_id: id,
        tipo: estado as any,
        monto: p.monto,
        referencia_externa: p.referencia_externa ?? null,
        detalle: 'Estado actualizado',
      }));
      return p;
    });
  }

  async createRefund(dto: CreateRefundDto, usuarioId?: number) {
    return this.dataSource.transaction(async (manager) => {
      const payment = await manager.findOne(Payment, { where: { id: dto.pago_id }, lock: { mode: 'pessimistic_write' } });
      if (!payment) throw new NotFoundException('Pago no encontrado');
      if (payment.estado !== 'CONFIRMADO' && payment.estado !== 'REEMBOLSO_PARCIAL') {
        throw new BadRequestException('Solo se pueden reembolsar pagos confirmados');
      }

      const refunds = await manager.find(Refund, {
        where: { pago_id: dto.pago_id, estado: In(['PENDIENTE', 'CONFIRMADO']) },
        lock: { mode: 'pessimistic_write' },
      });
      const refundedTotal = refunds.reduce((sum, r) => sum + Number(r.monto), 0);
      const remaining = Number(payment.monto) - refundedTotal;
      if (Number(dto.monto) > remaining + 0.0001) {
        throw new BadRequestException('El reembolso excede el monto disponible del pago');
      }

      const r = manager.create(Refund, {
        pago_id: dto.pago_id,
        monto: Number(dto.monto).toFixed(2),
        motivo: dto.motivo ?? null,
        estado: 'PENDIENTE',
        referencia_externa: dto.referencia_externa ?? null,
        usuario_id: usuarioId ?? null,
      });
      const savedRefund = await manager.save(r);

      await manager.save(manager.create(PaymentEvent, {
        pago_id: payment.id,
        tipo: 'REEMBOLSO_SOLICITADO',
        monto: Number(dto.monto).toFixed(2),
        referencia_externa: dto.referencia_externa ?? null,
        usuario_id: usuarioId ?? null,
        detalle: dto.motivo ?? 'Solicitud de reembolso',
      }));

      return savedRefund;
    });
  }
}
