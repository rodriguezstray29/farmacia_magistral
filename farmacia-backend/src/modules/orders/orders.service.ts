import { BadRequestException, Injectable, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { DataSource, Repository, MoreThanOrEqual } from 'typeorm';
import { dbQuery, getDbDialect, inPlaceholders } from '../../common/db/db-dialect.js';
import { Order } from './entities/order.entity.js';
import { OrderDetail } from './entities/order-detail.entity.js';
import { OrderHistory } from './entities/order-history.entity.js';
import { Reservation } from './entities/reservation.entity.js';
import { Cart } from '../cart/entities/cart.entity.js';
import { CartDetail } from '../cart/entities/cart-detail.entity.js';
import { Product } from '../catalog/entities/product.entity.js';
import { Batch } from '../inventory/entities/batch.entity.js';
import { StockMovement } from '../inventory/entities/stock-movement.entity.js';
import { Branch } from '../branches/entities/branch.entity.js';
import { CreateOrderDto, UpdateOrderStateDto } from './dto/order.dto.js';

@Injectable()
export class OrdersService implements OnModuleInit {
  private timer: NodeJS.Timeout | null = null;

  onModuleInit() {
    this.timer = setInterval(() => {
      this.releaseExpiredReservations().catch(() => {});
    }, 60000);
  }
  private readonly dbDialect;

  constructor(
    @InjectRepository(Order) private readonly orderRepo: Repository<Order>,
    @InjectRepository(OrderDetail) private readonly detailRepo: Repository<OrderDetail>,
    @InjectRepository(OrderHistory) private readonly historyRepo: Repository<OrderHistory>,
    @InjectRepository(Reservation) private readonly reservationRepo: Repository<Reservation>,
    @InjectRepository(Cart) private readonly cartRepo: Repository<Cart>,
    @InjectRepository(CartDetail) private readonly cartDetailRepo: Repository<CartDetail>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(Batch) private readonly batchRepo: Repository<Batch>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  private genCode() { return 'PED-' + Date.now(); }

  async createFromCart(dto: CreateOrderDto) {
    if (!dto.cliente_id) throw new BadRequestException('cliente_id requerido');
    return this.dataSource.transaction(async (manager) => {
      const branch = await manager.findOne(Branch, { where: { id: dto.sucursal_id } });
      if (!branch || !branch.activo) {
        throw new BadRequestException('Sucursal inválida o inactiva');
      }

      const momentoPago = dto.momento_pago ?? 'AL_PEDIR';
      const isDelivery = dto.tipo_entrega === 'DELIVERY';
      const isPickup = dto.tipo_entrega === 'RETIRO_SUCURSAL';

      if (isDelivery) {
        if (!dto.direccion_id || !dto.zona_delivery_id) {
          throw new BadRequestException('Para DELIVERY se requiere direccion_id y zona_delivery_id');
        }
        if (!['AL_PEDIR', 'AL_RECIBIR'].includes(momentoPago)) {
          throw new BadRequestException('Para DELIVERY el momento de pago debe ser AL_PEDIR o AL_RECIBIR');
        }

        const addressRows: Array<{ id: number; cliente_id: number; zona_delivery_id: number | null; activo: number | boolean }> = await dbQuery(
          manager,
          this.dbDialect,
          'SELECT id, cliente_id, zona_delivery_id, activo FROM direcciones_clientes WHERE id = ? LIMIT 1',
          [dto.direccion_id],
        );
        const address = addressRows[0];
        if (!address || Number(address.cliente_id) !== Number(dto.cliente_id) || !Boolean(address.activo)) {
          throw new BadRequestException('La dirección no es válida para el cliente');
        }
        if (address.zona_delivery_id !== null && Number(address.zona_delivery_id) !== Number(dto.zona_delivery_id)) {
          throw new BadRequestException('La zona de delivery no corresponde a la dirección seleccionada');
        }

        const zoneRows: Array<{ id: number; sucursal_id: number; activo: number | boolean }> = await dbQuery(
          manager,
          this.dbDialect,
          'SELECT id, sucursal_id, activo FROM zonas_entrega WHERE id = ? LIMIT 1',
          [dto.zona_delivery_id],
        );
        const zone = zoneRows[0];
        if (!zone || !Boolean(zone.activo) || Number(zone.sucursal_id) !== Number(dto.sucursal_id)) {
          throw new BadRequestException('La zona de delivery no es válida para la sucursal seleccionada');
        }
      } else if (isPickup) {
        if (!['AL_PEDIR', 'AL_RETIRAR'].includes(momentoPago)) {
          throw new BadRequestException('Para RETIRO_SUCURSAL el momento de pago debe ser AL_PEDIR o AL_RETIRAR');
        }
      } else {
        throw new BadRequestException('Tipo de entrega inválido');
      }

      const cart = await manager.findOne(Cart, { where: { cliente_id: dto.cliente_id, sucursal_id: dto.sucursal_id, estado: 'ACTIVO' } });
      if (!cart) throw new NotFoundException('Carrito activo no encontrado');
      const cartDetails = await manager.find(CartDetail, { where: { carrito_id: cart.id } });
      if (cartDetails.length === 0) throw new BadRequestException('Carrito vacío');

      let subtotal = 0;
      const order = manager.create(Order, {
        codigo_pedido: this.genCode(),
        cliente_id: dto.cliente_id,
        sucursal_id: dto.sucursal_id,
        direccion_id: isDelivery ? (dto.direccion_id ?? null) : null,
        zona_delivery_id: isDelivery ? (dto.zona_delivery_id ?? null) : null,
        tipo_entrega: dto.tipo_entrega,
        estado: 'PENDIENTE',
        momento_pago: momentoPago,
        subtotal: '0.00',
        descuento: '0.00',
        costo_delivery: '0.00',
        total: '0.00',
        observaciones: dto.observaciones ?? null,
        entrega_nombre: dto.entrega_nombre ?? null,
        entrega_telefono: dto.entrega_telefono ?? null,
        entrega_direccion: dto.entrega_direccion ?? null,
        entrega_referencia: dto.entrega_referencia ?? null,
        fecha_reserva_hasta: new Date(Date.now() + 30 * 60 * 1000),
      });
      const savedOrder = await manager.save(order);

      for (const cd of cartDetails) {
        const product = await manager.findOne(Product, { where: { id: cd.producto_id } });
        if (!product) throw new NotFoundException('Producto no encontrado');
        const price = Number(product.precio_venta);
        const lineSubtotal = price * cd.cantidad;
        subtotal += lineSubtotal;

        const od = manager.create(OrderDetail, {
          pedido_id: savedOrder.id,
          producto_id: cd.producto_id,
          cantidad: cd.cantidad,
          precio_unitario: price.toFixed(2),
          descuento_unitario: '0.00',
          subtotal: lineSubtotal.toFixed(2),
        });
        const savedOd = await manager.save(od);

        // Reserve stock FEFO
        const batches = await manager.find(Batch, {
          where: { sucursal_id: dto.sucursal_id, producto_id: cd.producto_id, estado: 'DISPONIBLE', fecha_vencimiento: MoreThanOrEqual(new Date()) },
          order: { fecha_vencimiento: 'ASC' },
          lock: { mode: 'pessimistic_write' },
        });
        let remaining = cd.cantidad;
        for (const b of batches) {
          if (remaining <= 0) break;
          const available = b.cantidad_actual;
          if (available <= 0) continue;
          const take = Math.min(available, remaining);
          // lock? In MySQL use FOR UPDATE not in TypeORM simple; rely on transaction
          b.cantidad_actual -= take;
          if (b.cantidad_actual === 0) b.estado = 'AGOTADO';
          await manager.save(b);

          const res = manager.create(Reservation, {
            pedido_id: savedOrder.id,
            detalle_pedido_id: savedOd.id,
            lote_id: b.id,
            cantidad: take,
            estado: 'ACTIVA',
            fecha_expiracion: savedOrder.fecha_reserva_hasta,
          });
          await manager.save(res);

          const movement = manager.create(StockMovement, {
            sucursal_id: dto.sucursal_id,
            producto_id: cd.producto_id,
            lote_id: b.id,
            usuario_id: null,
            tipo: 'RESERVA',
            cantidad: take,
            referencia_tipo: 'PEDIDO',
            referencia_id: savedOrder.id,
            motivo: 'Reserva por pedido',
          });
          await manager.save(movement);

          remaining -= take;
        }
        if (remaining > 0) throw new BadRequestException('Stock insuficiente para el pedido');
      }

      savedOrder.subtotal = subtotal.toFixed(2);
      savedOrder.total = subtotal.toFixed(2);
      await manager.save(savedOrder);

      // history
      await manager.save(manager.create(OrderHistory, {
        pedido_id: savedOrder.id,
        estado_anterior: null,
        estado_nuevo: 'PENDIENTE',
        comentario: 'Pedido creado',
      }));

      // mark cart converted
      cart.estado = 'CONVERTIDO';
      await manager.save(cart);

      return savedOrder;
    });
  }

  async findByCustomer(clienteId: number) {
    return this.orderRepo.find({ where: { cliente_id: clienteId }, order: { fecha_pedido: 'DESC' } });
  }

  async findAll() {
    return this.orderRepo.find({ order: { fecha_pedido: 'DESC' } });
  }

  async findOne(id: number) {
    const o = await this.orderRepo.findOne({ where: { id } });
    if (!o) throw new NotFoundException('Pedido no encontrado');
    return o;
  }

  private readonly orderTransitions: Record<string, string[]> = {
    PENDIENTE: ['RESERVADO', 'CONFIRMADO', 'CANCELADO', 'VENCIDO'],
    RESERVADO: ['CONFIRMADO', 'CANCELADO', 'VENCIDO'],
    CONFIRMADO: ['EN_PREPARACION', 'CANCELADO'],
    EN_PREPARACION: ['LISTO_PARA_RETIRO', 'CANCELADO'],
    LISTO_PARA_RETIRO: ['EN_CAMINO', 'ENTREGADO', 'CANCELADO'],
    EN_CAMINO: ['ENTREGADO', 'CANCELADO'],
    ENTREGADO: [],
    CANCELADO: [],
    VENCIDO: [],
  };

  async updateState(id: number, dto: UpdateOrderStateDto, usuarioId?: number) {
    return this.dataSource.transaction(async (manager) => {
      const order = await manager.findOne(Order, { where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!order) throw new NotFoundException('Pedido no encontrado');
      const prev = order.estado;
      if (!this.orderTransitions[prev]?.includes(dto.estado_nuevo)) {
        throw new BadRequestException(`Transición inválida de ${prev} a ${dto.estado_nuevo}`);
      }

      order.estado = dto.estado_nuevo;
      await manager.save(order);
      await manager.save(manager.create(OrderHistory, {
        pedido_id: id,
        usuario_id: usuarioId ?? null,
        estado_anterior: prev,
        estado_nuevo: dto.estado_nuevo,
        comentario: dto.comentario ?? null,
      }));

      if (dto.estado_nuevo === 'CANCELADO' || dto.estado_nuevo === 'VENCIDO') {
        const reservations = await manager.find(Reservation, {
          where: { pedido_id: id, estado: 'ACTIVA' },
          lock: { mode: 'pessimistic_write' },
        });
        for (const r of reservations) {
          r.estado = dto.estado_nuevo === 'VENCIDO' ? 'VENCIDA' : 'LIBERADA';
          await manager.save(r);
          const batch = await manager.findOne(Batch, { where: { id: r.lote_id }, lock: { mode: 'pessimistic_write' } });
          if (batch) {
            batch.cantidad_actual += r.cantidad;
            if (batch.estado === 'AGOTADO') batch.estado = 'DISPONIBLE';
            await manager.save(batch);
            await manager.save(manager.create(StockMovement, {
              sucursal_id: batch.sucursal_id,
              producto_id: batch.producto_id,
              lote_id: r.lote_id,
              usuario_id: usuarioId ?? null,
              tipo: 'LIBERACION_RESERVA',
              cantidad: r.cantidad,
              referencia_tipo: 'PEDIDO',
              referencia_id: id,
              motivo: dto.estado_nuevo === 'VENCIDO' ? 'Reserva vencida por pedido' : 'Reserva liberada por cancelación',
            }));
          }
        }
      }

      return order;
    });
  }

  async releaseExpiredReservations() {
    return this.dataSource.transaction(async (manager) => {
      const now = new Date();
      const expired = await manager.find(Reservation, {
        where: { estado: 'ACTIVA' },
        lock: { mode: 'pessimistic_write' },
      });
      const toRelease = expired.filter((r) => r.fecha_expiracion && r.fecha_expiracion < now);
      let released = 0;
      const affectedOrderIds = new Set<number>();

      for (const r of toRelease) {
        r.estado = 'VENCIDA';
        await manager.save(r);
        const batch = await manager.findOne(Batch, { where: { id: r.lote_id }, lock: { mode: 'pessimistic_write' } });
        if (batch) {
          batch.cantidad_actual += r.cantidad;
          if (batch.estado === 'AGOTADO') batch.estado = 'DISPONIBLE';
          await manager.save(batch);
          await manager.save(manager.create(StockMovement, {
            sucursal_id: batch.sucursal_id,
            producto_id: batch.producto_id,
            lote_id: r.lote_id,
            usuario_id: null,
            tipo: 'LIBERACION_RESERVA',
            cantidad: r.cantidad,
            referencia_tipo: 'PEDIDO',
            referencia_id: r.pedido_id,
            motivo: 'Reserva vencida liberada',
          }));
        }
        affectedOrderIds.add(r.pedido_id);
        released++;
      }

      for (const pedidoId of affectedOrderIds) {
        const order = await manager.findOne(Order, { where: { id: pedidoId }, lock: { mode: 'pessimistic_write' } });
        if (!order) continue;
        const stillActive = await manager.findOne(Reservation, { where: { pedido_id: pedidoId, estado: 'ACTIVA' } });
        if (stillActive) continue;
        if (order.estado === 'PENDIENTE' || order.estado === 'RESERVADO') {
          const prev = order.estado;
          order.estado = 'VENCIDO';
          await manager.save(order);
          await manager.save(manager.create(OrderHistory, {
            pedido_id: pedidoId,
            usuario_id: null,
            estado_anterior: prev,
            estado_nuevo: 'VENCIDO',
            comentario: 'Pedido vencido por expiración de reservas',
          }));
        }
      }

      return { released };
    });
  }


  async findOneDetailForAdmin(id: number) {
    const order = await this.orderRepo.findOne({ where: { id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');

    const [details, history, reservations, customerRows, paymentRows] = await Promise.all([
      this.detailRepo.find({ where: { pedido_id: id } as any, order: { id: 'ASC' } as any }),
      this.historyRepo.find({ where: { pedido_id: id } as any, order: { fecha_cambio: 'ASC', id: 'ASC' } as any }),
      this.reservationRepo.find({ where: { pedido_id: id } as any, order: { id: 'ASC' } as any }),
      dbQuery(
        this.dataSource,
        this.dbDialect,
        'SELECT id, nombre_completo, ci, telefono, correo_electronico FROM clientes WHERE id = ? LIMIT 1',
        [order.cliente_id],
      ),
      dbQuery(
        this.dataSource,
        this.dbDialect,
        'SELECT id, venta_id, pedido_id, metodo, monto, estado, referencia_externa, fecha_pago, fecha_creacion FROM pagos WHERE pedido_id = ? ORDER BY fecha_creacion DESC, id DESC',
        [id],
      ),
    ]);

    const productIds = [...new Set(details.map((d) => Number(d.producto_id)).filter((n) => Number.isFinite(n)))];
    const batchIds = [...new Set(reservations.map((r) => Number(r.lote_id)).filter((n) => Number.isFinite(n)))];
    const reservationProductIds = [...new Set(reservations.map((r: any) => Number(r.producto_id)).filter((n) => Number.isFinite(n)))];

    const [products, batches] = await Promise.all([
      productIds.length
        ? dbQuery(
            this.dataSource,
            this.dbDialect,
            `SELECT id, codigo, nombre, presentacion FROM productos WHERE id IN (${inPlaceholders(this.dbDialect, productIds)})`,
            productIds,
          )
        : Promise.resolve([]),
      batchIds.length
        ? dbQuery(
            this.dataSource,
            this.dbDialect,
            `SELECT id, producto_id, numero_lote, fecha_vencimiento FROM lotes_inventario WHERE id IN (${inPlaceholders(this.dbDialect, batchIds)})`,
            batchIds,
          )
        : Promise.resolve([]),
    ]);

    const batchProductIds = [...new Set((batches as any[]).map((b) => Number(b.producto_id)).filter((n) => Number.isFinite(n)))];
    const allProductIds = [...new Set([...productIds, ...reservationProductIds, ...batchProductIds])];
    const allProducts = allProductIds.length
      ? await dbQuery(
          this.dataSource,
          this.dbDialect,
          `SELECT id, codigo, nombre, presentacion FROM productos WHERE id IN (${inPlaceholders(this.dbDialect, allProductIds)})`,
          allProductIds,
        )
      : [];
    const productMap = new Map<number, any>((allProducts as any[]).map((p) => [Number(p.id), p]));
    const batchMap = new Map<number, any>((batches as any[]).map((b) => [Number(b.id), b]));

    const userIds = [...new Set(history.map((h) => h.usuario_id).filter((v): v is number => typeof v === 'number' && Number.isFinite(v)))];
    const users = userIds.length
      ? await dbQuery(
          this.dataSource,
          this.dbDialect,
          `SELECT id, nombre_completo, nombre_usuario FROM usuarios WHERE id IN (${inPlaceholders(this.dbDialect, userIds)})`,
          userIds,
        )
      : [];
    const userMap = new Map<number, any>((users as any[]).map((u) => [Number(u.id), u]));

    const customer = (customerRows as any[])[0]
      ? {
          id: Number((customerRows as any[])[0].id),
          nombre_completo: (customerRows as any[])[0].nombre_completo ?? null,
          ci: (customerRows as any[])[0].ci ?? null,
          telefono: (customerRows as any[])[0].telefono ?? null,
          correo_electronico: (customerRows as any[])[0].correo_electronico ?? null,
        }
      : null;

    return {
      ...order,
      cliente: customer,
      detalles: details.map((d) => {
        const product = productMap.get(Number(d.producto_id));
        return {
          id: Number(d.id),
          pedido_id: Number(d.pedido_id),
          producto_id: Number(d.producto_id),
          cantidad: Number(d.cantidad),
          precio_unitario: d.precio_unitario,
          descuento_unitario: d.descuento_unitario,
          subtotal: d.subtotal,
          producto: product
            ? {
                id: Number(product.id),
                codigo: product.codigo,
                nombre: product.nombre,
                presentacion: product.presentacion ?? null,
              }
            : null,
        };
      }),
      historial_estados: history.map((h) => {
        const user = h.usuario_id ? userMap.get(Number(h.usuario_id)) : null;
        return {
          id: Number(h.id),
          pedido_id: Number(h.pedido_id),
          usuario_id: h.usuario_id == null ? null : Number(h.usuario_id),
          usuario: user
            ? {
                id: Number(user.id),
                nombre_completo: user.nombre_completo ?? null,
                nombre_usuario: user.nombre_usuario ?? null,
              }
            : null,
          estado_anterior: h.estado_anterior,
          estado_nuevo: h.estado_nuevo,
          comentario: h.comentario ?? null,
          fecha_cambio: h.fecha_cambio,
        };
      }),
      reservas: reservations.map((r: any) => {
        const batch = batchMap.get(Number(r.lote_id));
        const product = batch ? productMap.get(Number(batch.producto_id)) : null;
        return {
          id: Number(r.id),
          pedido_id: Number(r.pedido_id),
          detalle_pedido_id: Number(r.detalle_pedido_id),
          lote_id: Number(r.lote_id),
          cantidad: Number(r.cantidad),
          estado: r.estado,
          fecha_reserva: r.fecha_reserva,
          fecha_expiracion: r.fecha_expiracion,
          lote: batch
            ? {
                id: Number(batch.id),
                numero_lote: batch.numero_lote ?? null,
                fecha_vencimiento: batch.fecha_vencimiento ?? null,
              }
            : null,
          producto: product
            ? {
                id: Number(product.id),
                codigo: product.codigo,
                nombre: product.nombre,
              }
            : null,
        };
      }),
      pagos: (paymentRows as any[]).map((p) => ({
        id: Number(p.id),
        venta_id: p.venta_id == null ? null : Number(p.venta_id),
        pedido_id: p.pedido_id == null ? null : Number(p.pedido_id),
        metodo: p.metodo,
        monto: p.monto,
        estado: p.estado,
        referencia_externa: p.referencia_externa ?? null,
        fecha_pago: p.fecha_pago ?? null,
        fecha_creacion: p.fecha_creacion ?? null,
      })),
    };
  }

  async findOneByCode(codigo: string) {
    const o = await this.orderRepo.findOne({ where: { codigo_pedido: codigo } as any });
    if (!o) throw new NotFoundException('Pedido no encontrado');
    return o;
  }

  async findOneDetailForOwnerByCode(codigo: string, clienteId: number) {
    const order = await this.findOneByCode(codigo);
    if (Number(order.cliente_id) !== Number(clienteId)) {
      throw new NotFoundException('Pedido no encontrado');
    }

    const [details, history, reservations, customerRows, paymentRows] = await Promise.all([
      this.detailRepo.find({ where: { pedido_id: order.id } as any, order: { id: 'ASC' } as any }),
      this.historyRepo.find({ where: { pedido_id: order.id } as any, order: { fecha_cambio: 'ASC', id: 'ASC' } as any }),
      this.reservationRepo.find({ where: { pedido_id: order.id } as any, order: { id: 'ASC' } as any }),
      dbQuery(
        this.dataSource,
        this.dbDialect,
        'SELECT id, nombre_completo, ci, telefono, correo_electronico FROM clientes WHERE id = ? LIMIT 1',
        [order.cliente_id],
      ),
      dbQuery(
        this.dataSource,
        this.dbDialect,
        'SELECT id, venta_id, pedido_id, metodo, monto, estado, referencia_externa, fecha_pago, fecha_creacion FROM pagos WHERE pedido_id = ? ORDER BY fecha_creacion DESC, id DESC',
        [order.id],
      ),
    ]);

    const productIds = [...new Set(details.map((d) => Number(d.producto_id)).filter((n) => Number.isFinite(n)))];
    const batchIds = [...new Set(reservations.map((r) => Number(r.lote_id)).filter((n) => Number.isFinite(n)))];
    const reservationProductIds = [...new Set(reservations.map((r: any) => Number(r.producto_id)).filter((n) => Number.isFinite(n)))];

    const [products, batches] = await Promise.all([
      productIds.length
        ? dbQuery(
            this.dataSource,
            this.dbDialect,
            `SELECT id, codigo, nombre, presentacion FROM productos WHERE id IN (${inPlaceholders(this.dbDialect, productIds)})`,
            productIds,
          )
        : Promise.resolve([]),
      batchIds.length
        ? dbQuery(
            this.dataSource,
            this.dbDialect,
            `SELECT id, producto_id, numero_lote, fecha_vencimiento FROM lotes_inventario WHERE id IN (${inPlaceholders(this.dbDialect, batchIds)})`,
            batchIds,
          )
        : Promise.resolve([]),
    ]);

    const batchProductIds = [...new Set((batches as any[]).map((b) => Number(b.producto_id)).filter((n) => Number.isFinite(n)))];
    const allProductIds = [...new Set([...productIds, ...reservationProductIds, ...batchProductIds])];
    const allProducts = allProductIds.length
      ? await dbQuery(
          this.dataSource,
          this.dbDialect,
          `SELECT id, codigo, nombre, presentacion FROM productos WHERE id IN (${inPlaceholders(this.dbDialect, allProductIds)})`,
          allProductIds,
        )
      : [];
    const productMap = new Map<number, any>((allProducts as any[]).map((p) => [Number(p.id), p]));
    const batchMap = new Map<number, any>((batches as any[]).map((b) => [Number(b.id), b]));

    const userIds = [...new Set(history.map((h) => h.usuario_id).filter((v): v is number => typeof v === 'number' && Number.isFinite(v)))];
    const users = userIds.length
      ? await dbQuery(
          this.dataSource,
          this.dbDialect,
          `SELECT id, nombre_completo, nombre_usuario FROM usuarios WHERE id IN (${inPlaceholders(this.dbDialect, userIds)})`,
          userIds,
        )
      : [];
    const userMap = new Map<number, any>((users as any[]).map((u) => [Number(u.id), u]));

    const customer = (customerRows as any[])[0]
      ? {
          id: Number((customerRows as any[])[0].id),
          nombre_completo: (customerRows as any[])[0].nombre_completo ?? null,
          ci: (customerRows as any[])[0].ci ?? null,
          telefono: (customerRows as any[])[0].telefono ?? null,
          correo_electronico: (customerRows as any[])[0].correo_electronico ?? null,
        }
      : null;

    return {
      ...order,
      cliente: customer,
      detalles: details.map((d) => {
        const product = productMap.get(Number(d.producto_id));
        return {
          id: Number(d.id),
          pedido_id: Number(d.pedido_id),
          producto_id: Number(d.producto_id),
          cantidad: Number(d.cantidad),
          precio_unitario: d.precio_unitario,
          descuento_unitario: d.descuento_unitario,
          subtotal: d.subtotal,
          producto: product
            ? {
                id: Number(product.id),
                codigo: product.codigo,
                nombre: product.nombre,
                presentacion: product.presentacion ?? null,
              }
            : null,
        };
      }),
      historial_estados: history.map((h) => {
        const user = h.usuario_id ? userMap.get(Number(h.usuario_id)) : null;
        return {
          id: Number(h.id),
          pedido_id: Number(h.pedido_id),
          usuario_id: h.usuario_id == null ? null : Number(h.usuario_id),
          usuario: user
            ? {
                id: Number(user.id),
                nombre_completo: user.nombre_completo ?? null,
                nombre_usuario: user.nombre_usuario ?? null,
              }
            : null,
          estado_anterior: h.estado_anterior,
          estado_nuevo: h.estado_nuevo,
          comentario: h.comentario ?? null,
          fecha_cambio: h.fecha_cambio,
        };
      }),
      reservas: reservations.map((r: any) => {
        const batch = batchMap.get(Number(r.lote_id));
        const product = batch ? productMap.get(Number(batch.producto_id)) : productMap.get(Number(r.producto_id));
        return {
          id: Number(r.id),
          pedido_id: Number(r.pedido_id),
          detalle_pedido_id: Number(r.detalle_pedido_id),
          lote_id: Number(r.lote_id),
          cantidad: Number(r.cantidad),
          estado: r.estado,
          fecha_reserva: r.fecha_reserva,
          fecha_expiracion: r.fecha_expiracion,
          lote: batch
            ? {
                id: Number(batch.id),
                numero_lote: batch.numero_lote ?? null,
                fecha_vencimiento: batch.fecha_vencimiento ?? null,
              }
            : null,
          producto: product
            ? {
                id: Number(product.id),
                codigo: product.codigo,
                nombre: product.nombre,
              }
            : null,
        };
      }),
      pagos: (paymentRows as any[]).map((p) => ({
        id: Number(p.id),
        venta_id: p.venta_id == null ? null : Number(p.venta_id),
        pedido_id: p.pedido_id == null ? null : Number(p.pedido_id),
        metodo: p.metodo,
        monto: p.monto,
        estado: p.estado,
        referencia_externa: p.referencia_externa ?? null,
        fecha_pago: p.fecha_pago ?? null,
        fecha_creacion: p.fecha_creacion ?? null,
      })),
    };
  }
  async getWhatsAppLink(pedidoId: number) {
    const rows: any[] = await dbQuery(this.dataSource, this.dbDialect, "SELECT valor FROM configuracion_sistema WHERE clave = 'WHATSAPP_NUMERO'");
    const numero = rows?.[0]?.valor ?? '';
    const order = await this.findOne(pedidoId);
    const msg = encodeURIComponent(`Hola, consulta sobre pedido ${order.codigo_pedido}`);
    return { url: `https://wa.me/${numero}?text=${msg}` };
  }
}