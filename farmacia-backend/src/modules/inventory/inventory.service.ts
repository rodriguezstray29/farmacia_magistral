import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In, Repository, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { dbQuery, getDbDialect, inPlaceholders } from '../../common/db/db-dialect.js';
import { Purchase } from './entities/purchase.entity.js';
import { PurchaseDetail } from './entities/purchase-detail.entity.js';
import { Batch } from './entities/batch.entity.js';
import { StockMovement } from './entities/stock-movement.entity.js';
import { PurchasePayment } from './entities/purchase-payment.entity.js';
import { CreatePurchaseDto, AdjustStockDto, CreateOpeningInventoryDto, CreatePurchasePaymentDto } from './dto/purchase.dto.js';
import { Branch } from '../branches/entities/branch.entity.js';
import { Supplier } from '../catalog/entities/supplier.entity.js';
import { Product } from '../catalog/entities/product.entity.js';

@Injectable()
export class InventoryService {
  private readonly dbDialect;

  constructor(
    @InjectRepository(Purchase) private readonly purchaseRepo: Repository<Purchase>,
    @InjectRepository(PurchaseDetail) private readonly detailRepo: Repository<PurchaseDetail>,
    @InjectRepository(Batch) private readonly batchRepo: Repository<Batch>,
    @InjectRepository(StockMovement) private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(PurchasePayment) private readonly purchasePaymentRepo: Repository<PurchasePayment>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  private normalizeDateOnly(value: string | Date | null | undefined): Date | null {
    if (!value) return null;
    const d = value instanceof Date ? value : new Date(value);
    if (Number.isNaN(d.getTime())) return null;
    // Normaliza a fecha local sin desplazar por zona horaria al comparar YYYY-MM-DD
    return new Date(d.getFullYear(), d.getMonth(), d.getDate());
  }

  private validateBatchDates(fechaFabricacion?: string | Date | null, fechaVencimiento?: string | Date | null) {
    const fab = this.normalizeDateOnly(fechaFabricacion ?? null);
    const ven = this.normalizeDateOnly(fechaVencimiento ?? null);
    if (!ven) throw new BadRequestException('La fecha de vencimiento es inválida.');
    if (fab && fab > ven) {
      throw new BadRequestException('La fecha de fabricación no puede ser posterior a la fecha de vencimiento.');
    }
  }

  async registerPurchase(dto: CreatePurchaseDto) {
    return this.dataSource.transaction(async (manager) => {
      const branch = await manager.findOne(Branch, { where: { id: dto.sucursal_id } as any });
      if (!branch) throw new NotFoundException('Sucursal no encontrada');
      const supplier = await manager.findOne(Supplier, { where: { id: dto.proveedor_id } as any });
      if (!supplier) throw new NotFoundException('Proveedor no encontrado');

      const numeroDocumento = dto.numero_documento?.trim() || null;
      if (numeroDocumento) {
        const dup = await manager.findOne(Purchase, {
          where: { proveedor_id: dto.proveedor_id, numero_documento: numeroDocumento, estado: 'REGISTRADA' } as any,
        });
        if (dup) {
          throw new BadRequestException(`Ya existe una compra registrada con el documento "${numeroDocumento}" para este proveedor.`);
        }
      }

      if (!dto.detalles || dto.detalles.length === 0) {
        throw new BadRequestException('La compra debe incluir al menos un producto.');
      }

      for (const d of dto.detalles) {
        const product = await manager.findOne(Product, { where: { id: d.producto_id } as any });
        if (!product) throw new NotFoundException(`Producto ${d.producto_id} no encontrado`);
        if ((product as any).activo === false) throw new BadRequestException(`El producto ${(product as any).nombre} está inactivo.`);
        this.validateBatchDates(d.fecha_fabricacion ?? null, d.fecha_vencimiento);
      }

      const subtotal = dto.detalles.reduce((s, d) => s + d.cantidad * d.costo_unitario, 0);
      const purchase = manager.create(Purchase, {
        sucursal_id: dto.sucursal_id,
        proveedor_id: dto.proveedor_id,
        usuario_id: dto.usuario_id,
        numero_documento: numeroDocumento,
        fecha_compra: dto.fecha_compra ? new Date(dto.fecha_compra) : new Date(),
        subtotal: subtotal.toFixed(2),
        descuento: '0.00',
        total: subtotal.toFixed(2),
        estado: 'REGISTRADA',
        observaciones: dto.observaciones?.trim() || null,
      });
      const savedPurchase = await manager.save(purchase);

      for (const d of dto.detalles) {
        const detailSubtotal = d.cantidad * d.costo_unitario;
        const detail = manager.create(PurchaseDetail, {
          compra_id: savedPurchase.id,
          producto_id: d.producto_id,
          cantidad: d.cantidad,
          costo_unitario: d.costo_unitario.toFixed(2),
          subtotal: detailSubtotal.toFixed(2),
        });
        const savedDetail = await manager.save(detail);

        const batch = manager.create(Batch, {
          detalle_compra_id: savedDetail.id,
          sucursal_id: dto.sucursal_id,
          producto_id: d.producto_id,
          numero_lote: d.numero_lote.trim(),
          fecha_fabricacion: d.fecha_fabricacion ? new Date(d.fecha_fabricacion) : null,
          fecha_vencimiento: new Date(d.fecha_vencimiento),
          cantidad_inicial: d.cantidad,
          cantidad_actual: d.cantidad,
          costo_unitario: d.costo_unitario.toFixed(2),
          estado: 'DISPONIBLE',
        });
        const savedBatch = await manager.save(batch);

        const movement = manager.create(StockMovement, {
          sucursal_id: dto.sucursal_id,
          producto_id: d.producto_id,
          lote_id: savedBatch.id,
          usuario_id: dto.usuario_id ?? null,
          tipo: 'ENTRADA_COMPRA',
          cantidad: d.cantidad,
          referencia_tipo: 'COMPRA',
          referencia_id: savedPurchase.id,
          motivo: 'Compra registrada',
        });
        await manager.save(movement);

        // Actualiza costos del producto (y precio de venta solo si se envía explícitamente).
        const product = await manager.findOne(Product, { where: { id: d.producto_id } as any });
        if (product) {
          (product as any).ultimo_costo = d.costo_unitario.toFixed(2);
          if (d.precio_venta !== undefined && d.precio_venta !== null && Number(d.precio_venta) >= 0) {
            (product as any).precio_venta = Number(d.precio_venta).toFixed(2);
          }
          // costo_promedio simple: promedio entre costo_promedio previo y nuevo costo (si existe previo)
          const prevAvg = (product as any).costo_promedio ? Number((product as any).costo_promedio) : null;
          (product as any).costo_promedio = prevAvg !== null && Number.isFinite(prevAvg)
            ? ((prevAvg + d.costo_unitario) / 2).toFixed(2)
            : d.costo_unitario.toFixed(2);
          await manager.save(product);
        }
      }

      return savedPurchase;
    });
  }

  async findAllPurchases() {
    const purchases = await this.purchaseRepo.find({ order: { fecha_compra: 'DESC' } });
    const supplierIds = [...new Set(purchases.map((p) => p.proveedor_id))];
    const branchIds = [...new Set(purchases.map((p) => p.sucursal_id))];
    const [suppliers, branches, summaryMap] = await Promise.all([
      supplierIds.length ? this.dataSource.getRepository(Supplier).find({ where: { id: In(supplierIds) } as any }) : Promise.resolve([]),
      branchIds.length ? this.dataSource.getRepository(Branch).find({ where: { id: In(branchIds) } as any }) : Promise.resolve([]),
      this.getPaymentSummariesSafe(purchases.map((p) => Number(p.id))),
    ]);
    const supplierMap = new Map((suppliers as any[]).map((s: any) => [Number(s.id), s]));
    const branchMap = new Map((branches as any[]).map((b: any) => [Number(b.id), b]));
    return purchases.map((p) => ({
      ...p,
      proveedor: supplierMap.get(Number(p.proveedor_id)) ?? null,
      sucursal: branchMap.get(Number(p.sucursal_id)) ?? null,
      pago_resumen: summaryMap.get(Number(p.id)) ?? { total_pagado: 0, saldo_pendiente: Number(p.total ?? 0), estado_pago: 'PENDIENTE' as const, disponible: false },
    }));
  }

  private computePaymentStatus(total: number, pagado: number): 'PENDIENTE' | 'PARCIAL' | 'PAGADO' {
    const t = Number(total.toFixed(2));
    const p = Number(pagado.toFixed(2));
    if (p <= 0) return 'PENDIENTE';
    if (p + 0.0001 >= t) return 'PAGADO';
    return 'PARCIAL';
  }

  private async getPaymentSummaries(compraIds: number[]) {
    if (compraIds.length === 0) return new Map<number, { total_pagado: number; saldo_pendiente: number; estado_pago: 'PENDIENTE' | 'PARCIAL' | 'PAGADO'; disponible: boolean }>();
    const rows: Array<{ compra_id: string | number; total_pagado: string | number }> = await dbQuery(
      this.dataSource,
      this.dbDialect,
      `SELECT compra_id, COALESCE(SUM(monto), 0) AS total_pagado
       FROM pagos_compra
       WHERE compra_id IN (${inPlaceholders(this.dbDialect, compraIds)}) AND estado = 'CONFIRMADO'
       GROUP BY compra_id`,
      compraIds,
    );
    const paidMap = new Map<number, number>();
    for (const r of rows) paidMap.set(Number(r.compra_id), Number(r.total_pagado ?? 0));

    const purchases = await this.purchaseRepo.find({ where: { id: In(compraIds) } as any });
    const out = new Map<number, { total_pagado: number; saldo_pendiente: number; estado_pago: 'PENDIENTE' | 'PARCIAL' | 'PAGADO'; disponible: boolean }>();
    for (const p of purchases) {
      const total = Number(p.total ?? 0);
      const pagado = Number((paidMap.get(Number(p.id)) ?? 0).toFixed(2));
      const saldo = Number(Math.max(0, total - pagado).toFixed(2));
      out.set(Number(p.id), { total_pagado: pagado, saldo_pendiente: saldo, estado_pago: this.computePaymentStatus(total, pagado), disponible: true });
    }
    // Include ids not found in purchases map? not expected
    for (const id of compraIds) {
      if (!out.has(id)) out.set(id, { total_pagado: 0, saldo_pendiente: 0, estado_pago: 'PENDIENTE', disponible: true });
    }
    return out;
  }

  private async getPaymentSummariesSafe(compraIds: number[]) {
    try {
      return await this.getPaymentSummaries(compraIds);
    } catch {
      // Si la migración de pagos_compra no fue aplicada aún, no romper listado/detalle de compras.
      return new Map<number, { total_pagado: number; saldo_pendiente: number; estado_pago: 'PENDIENTE' | 'PARCIAL' | 'PAGADO'; disponible: boolean }>();
    }
  }

  async findOnePurchase(id: number) {
    const p = await this.purchaseRepo.findOne({ where: { id } as any });
    if (!p) throw new NotFoundException('Compra no encontrada');
    const details = await this.detailRepo.find({ where: { compra_id: id } as any, order: { id: 'ASC' } });
    const detailIds = details.map((d) => d.id);
    const batches = detailIds.length ? await this.batchRepo.find({ where: detailIds.map((did) => ({ detalle_compra_id: did })) as any }) : [];
    const productIds = [...new Set(details.map((d) => d.producto_id))];
    const products = productIds.length ? await this.dataSource.getRepository(Product).find({ where: { id: In(productIds) } as any }) : [];
    const productMap = new Map(products.map((pr: any) => [Number(pr.id), pr]));
    const batchByDetail = new Map<number, Batch>();
    for (const b of batches) batchByDetail.set(Number(b.detalle_compra_id), b);
    const supplier = await this.dataSource.getRepository(Supplier).findOne({ where: { id: p.proveedor_id } as any });
    const branch = await this.dataSource.getRepository(Branch).findOne({ where: { id: p.sucursal_id } as any });
    const summaryMap = await this.getPaymentSummariesSafe([Number(p.id)]);
    const summary = summaryMap.get(Number(p.id)) ?? { total_pagado: 0, saldo_pendiente: Number(p.total ?? 0), estado_pago: 'PENDIENTE' as const, disponible: false };
    return {
      ...p,
      proveedor: supplier ?? null,
      sucursal: branch ?? null,
      pago_resumen: summary,
      detalles: details.map((d) => {
        const batch = batchByDetail.get(Number(d.id));
        const product = productMap.get(Number(d.producto_id));
        return {
          ...d,
          producto: product ? { id: product.id, codigo: (product as any).codigo, nombre: (product as any).nombre } : null,
          lote: batch ? {
            id: batch.id,
            numero_lote: batch.numero_lote,
            fecha_fabricacion: batch.fecha_fabricacion,
            fecha_vencimiento: batch.fecha_vencimiento,
            cantidad_inicial: batch.cantidad_inicial,
            cantidad_actual: batch.cantidad_actual,
            estado: batch.estado,
          } : null,
        };
      }),
    };
  }

  async findPurchasePayments(compraId: number) {
    const purchase = await this.purchaseRepo.findOne({ where: { id: compraId } as any });
    if (!purchase) throw new NotFoundException('Compra no encontrada');
    try {
      const payments = await this.purchasePaymentRepo.find({ where: { compra_id: compraId } as any, order: { fecha_pago: 'DESC', id: 'DESC' } });
      const summaryMap = await this.getPaymentSummaries([compraId]);
      const summary = summaryMap.get(compraId) ?? { total_pagado: 0, saldo_pendiente: Number(purchase.total ?? 0), estado_pago: 'PENDIENTE' as const, disponible: true };
      return { compra_id: compraId, total_compra: Number(purchase.total ?? 0), ...summary, pagos: payments };
    } catch (err: any) {
      const msg = String(err?.message ?? err);
      if (msg.toLowerCase().includes('pagos_compra') || msg.toLowerCase().includes("doesn't exist") || msg.toLowerCase().includes('does not exist') || msg.toLowerCase().includes('exist')) {
        throw new BadRequestException('La tabla pagos_compra no existe aún. Aplique la migración database/migrations/2026-12-14-pagos-compra.sql en la BD de pruebas.');
      }
      throw err;
    }
  }

  async createPurchasePayment(compraId: number, dto: CreatePurchasePaymentDto) {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const purchase = await manager.findOne(Purchase, { where: { id: compraId } as any, lock: { mode: 'pessimistic_write' } });
        if (!purchase) throw new NotFoundException('Compra no encontrada');
        if (purchase.estado === 'ANULADA') throw new BadRequestException('No se pueden registrar pagos para una compra anulada.');

        const monto = Number(Number(dto.monto).toFixed(2));
        if (!Number.isFinite(monto) || monto <= 0) throw new BadRequestException('El monto debe ser mayor a cero.');

        const total = Number(purchase.total ?? 0);
        const confirmedRows: Array<{ total_pagado: string | number }> = await dbQuery(
          manager,
          this.dbDialect,
          `SELECT COALESCE(SUM(monto), 0) AS total_pagado FROM pagos_compra WHERE compra_id = ? AND estado = 'CONFIRMADO' FOR UPDATE`,
          [compraId],
        );
        const pagado = Number(confirmedRows?.[0]?.total_pagado ?? 0);
        const saldo = Number((total - pagado).toFixed(2));
        if (monto - saldo > 0.009) {
          throw new BadRequestException(`El monto excede el saldo pendiente. Saldo pendiente: Bs ${saldo.toFixed(2)}.`);
        }

        const payment = manager.create(PurchasePayment, {
          compra_id: compraId,
          proveedor_id: purchase.proveedor_id,
          usuario_id: dto.usuario_id ?? null,
          monto: monto.toFixed(2),
          metodo: dto.metodo,
          fecha_pago: dto.fecha_pago ? new Date(dto.fecha_pago) : new Date(),
          referencia: dto.referencia?.trim() || null,
          observaciones: dto.observaciones?.trim() || null,
          estado: 'PENDIENTE',
        });
        return manager.save(payment);
      });
    } catch (err: any) {
      if (err instanceof BadRequestException || err instanceof NotFoundException) throw err;
      const msg = String(err?.message ?? err);
      if (msg.toLowerCase().includes('pagos_compra') || msg.toLowerCase().includes("doesn't exist") || msg.toLowerCase().includes('does not exist')) {
        throw new BadRequestException('La tabla pagos_compra no existe aún. Aplique la migración database/migrations/2026-12-14-pagos-compra.sql en la BD de pruebas.');
      }
      throw err;
    }
  }

  async confirmPurchasePayment(pagoId: number, usuarioId?: number) {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const payment = await manager.findOne(PurchasePayment, { where: { id: pagoId } as any, lock: { mode: 'pessimistic_write' } });
        if (!payment) throw new NotFoundException('Pago no encontrado');
        if (payment.estado === 'CONFIRMADO') throw new BadRequestException('El pago ya está confirmado.');
        if (payment.estado === 'ANULADO') throw new BadRequestException('No se puede confirmar un pago anulado.');

        const purchase = await manager.findOne(Purchase, { where: { id: payment.compra_id } as any, lock: { mode: 'pessimistic_write' } });
        if (!purchase) throw new NotFoundException('Compra no encontrada');
        if (purchase.estado === 'ANULADA') throw new BadRequestException('No se puede confirmar un pago de una compra anulada.');

        const total = Number(purchase.total ?? 0);
        const confirmedRows: Array<{ total_pagado: string | number }> = await dbQuery(
          manager,
          this.dbDialect,
          `SELECT COALESCE(SUM(monto), 0) AS total_pagado FROM pagos_compra WHERE compra_id = ? AND estado = 'CONFIRMADO' AND id <> ? FOR UPDATE`,
          [payment.compra_id, payment.id],
        );
        const pagadoSinEste = Number(confirmedRows?.[0]?.total_pagado ?? 0);
        const saldo = Number((total - pagadoSinEste).toFixed(2));
        const monto = Number(payment.monto ?? 0);
        if (monto - saldo > 0.009) {
          throw new BadRequestException(`No se puede confirmar: el monto excede el saldo pendiente actual (Bs ${saldo.toFixed(2)}).`);
        }

        payment.estado = 'CONFIRMADO';
        if (!payment.fecha_pago) payment.fecha_pago = new Date();
        if (usuarioId && !payment.usuario_id) payment.usuario_id = usuarioId;
        return manager.save(payment);
      });
    } catch (err: any) {
      if (err instanceof BadRequestException || err instanceof NotFoundException) throw err;
      const msg = String(err?.message ?? err);
      if (msg.toLowerCase().includes('pagos_compra') || msg.toLowerCase().includes("doesn't exist") || msg.toLowerCase().includes('does not exist')) {
        throw new BadRequestException('La tabla pagos_compra no existe aún. Aplique la migración database/migrations/2026-12-14-pagos-compra.sql en la BD de pruebas.');
      }
      throw err;
    }
  }

  async cancelPurchasePayment(pagoId: number) {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const payment = await manager.findOne(PurchasePayment, { where: { id: pagoId } as any, lock: { mode: 'pessimistic_write' } });
        if (!payment) throw new NotFoundException('Pago no encontrado');
        if (payment.estado === 'ANULADO') throw new BadRequestException('El pago ya está anulado.');
        if (payment.estado === 'CONFIRMADO') throw new BadRequestException('No se puede anular un pago ya confirmado.');
        payment.estado = 'ANULADO';
        return manager.save(payment);
      });
    } catch (err: any) {
      if (err instanceof BadRequestException || err instanceof NotFoundException) throw err;
      const msg = String(err?.message ?? err);
      if (msg.toLowerCase().includes('pagos_compra') || msg.toLowerCase().includes("doesn't exist") || msg.toLowerCase().includes('does not exist')) {
        throw new BadRequestException('La tabla pagos_compra no existe aún. Aplique la migración database/migrations/2026-12-14-pagos-compra.sql en la BD de pruebas.');
      }
      throw err;
    }
  }

  async getStock(sucursalId: number, productoId: number) {
    // Usa la vista SQL para mantener coherencia con reservas activas no expiradas y lotes no vencidos.
    const rows: Array<{ stock_disponible: number | string | null }> = await dbQuery(
      this.dataSource,
      this.dbDialect,
      'SELECT stock_disponible FROM vista_stock_disponible WHERE producto_id = ? AND sucursal_id = ? LIMIT 1',
      [productoId, sucursalId],
    );

    if (!rows.length) return 0;
    const value = Number(rows[0].stock_disponible ?? 0);
    return Number.isFinite(value) ? value : 0;
  }

  async findBatchesFEFO(productoId: number, sucursalId: number) {
    return this.batchRepo.find({
      where: { producto_id: productoId, sucursal_id: sucursalId, estado: 'DISPONIBLE', fecha_vencimiento: MoreThanOrEqual(new Date()) } as any,
      order: { fecha_vencimiento: 'ASC' },
    });
  }

  async findBatches(filters: { sucursalId?: number; productoId?: number; estado?: string }) {
    const where: any = {};
    if (filters.sucursalId) where.sucursal_id = filters.sucursalId;
    if (filters.productoId) where.producto_id = filters.productoId;
    if (filters.estado) where.estado = filters.estado;

    const batches = await this.batchRepo.find({ where, order: { fecha_vencimiento: 'ASC', id: 'DESC' } });
    if (batches.length === 0) return [];

    const productIds = [...new Set(batches.map((b) => Number(b.producto_id)))];
    const branchIds = [...new Set(batches.map((b) => Number(b.sucursal_id)))];
    const [products, branches] = await Promise.all([
      productIds.length ? this.dataSource.getRepository(Product).find({ where: { id: In(productIds) } as any }) : Promise.resolve([]),
      branchIds.length ? this.dataSource.getRepository(Branch).find({ where: { id: In(branchIds) } as any }) : Promise.resolve([]),
    ]);
    const productMap = new Map(products.map((p: any) => [Number(p.id), p]));
    const branchMap = new Map(branches.map((b: any) => [Number(b.id), b]));

    return batches.map((b) => {
      const product = productMap.get(Number(b.producto_id));
      const branch = branchMap.get(Number(b.sucursal_id));
      return {
        ...b,
        producto: product ? { id: product.id, codigo: (product as any).codigo, nombre: (product as any).nombre } : null,
        sucursal: branch ? { id: branch.id, nombre: (branch as any).nombre } : null,
      };
    });
  }

  async findMovements(filters: { sucursalId?: number; productoId?: number; loteId?: number; tipo?: string; desde?: string; hasta?: string; limit?: number }) {
    const qb = this.movementRepo.createQueryBuilder('m').orderBy('m.fecha_movimiento', 'DESC').addOrderBy('m.id', 'DESC');
    if (filters.sucursalId) qb.andWhere('m.sucursal_id = :sucursalId', { sucursalId: filters.sucursalId });
    if (filters.productoId) qb.andWhere('m.producto_id = :productoId', { productoId: filters.productoId });
    if (filters.loteId) qb.andWhere('m.lote_id = :loteId', { loteId: filters.loteId });
    if (filters.tipo) qb.andWhere('m.tipo = :tipo', { tipo: filters.tipo });
    if (filters.desde) qb.andWhere('m.fecha_movimiento >= :desde', { desde: `${filters.desde} 00:00:00` });
    if (filters.hasta) qb.andWhere('m.fecha_movimiento <= :hasta', { hasta: `${filters.hasta} 23:59:59` });
    qb.limit(Math.min(Math.max(filters.limit ?? 200, 1), 500));

    const movements = await qb.getMany();
    if (movements.length === 0) return [];

    const productIds = [...new Set(movements.map((m) => Number(m.producto_id)))];
    const branchIds = [...new Set(movements.map((m) => Number(m.sucursal_id)))];
    const batchIds = [...new Set(movements.map((m) => m.lote_id).filter((id): id is number => id !== null && id !== undefined).map(Number))];
    const [products, branches, batches] = await Promise.all([
      productIds.length ? this.dataSource.getRepository(Product).find({ where: { id: In(productIds) } as any }) : Promise.resolve([]),
      branchIds.length ? this.dataSource.getRepository(Branch).find({ where: { id: In(branchIds) } as any }) : Promise.resolve([]),
      batchIds.length ? this.batchRepo.find({ where: { id: In(batchIds) } as any }) : Promise.resolve([]),
    ]);
    const productMap = new Map(products.map((p: any) => [Number(p.id), p]));
    const branchMap = new Map(branches.map((b: any) => [Number(b.id), b]));
    const batchMap = new Map(batches.map((b: any) => [Number(b.id), b]));

    return movements.map((m) => {
      const product = productMap.get(Number(m.producto_id));
      const branch = branchMap.get(Number(m.sucursal_id));
      const batch = m.lote_id ? batchMap.get(Number(m.lote_id)) : null;
      return {
        ...m,
        producto: product ? { id: product.id, codigo: (product as any).codigo, nombre: (product as any).nombre } : null,
        sucursal: branch ? { id: branch.id, nombre: (branch as any).nombre } : null,
        lote: batch ? { id: batch.id, numero_lote: (batch as any).numero_lote } : null,
      };
    });
  }

  async createOpeningInventory(dto: CreateOpeningInventoryDto) {
    return this.dataSource.transaction(async (manager) => {
      const branch = await manager.findOne(Branch, { where: { id: dto.sucursal_id } as any });
      if (!branch) throw new NotFoundException('Sucursal no encontrada');
      if (!dto.items || dto.items.length === 0) throw new BadRequestException('Debe incluir al menos un ítem de apertura.');

      const motivo = dto.motivo?.trim();
      if (!motivo) throw new BadRequestException('El motivo de apertura es obligatorio.');

      const created: Batch[] = [];

      for (const item of dto.items) {
        const product = await manager.findOne(Product, { where: { id: item.producto_id } as any });
        if (!product) throw new NotFoundException(`Producto ${item.producto_id} no encontrado`);
        if ((product as any).activo === false) throw new BadRequestException(`El producto ${(product as any).nombre} está inactivo.`);
        this.validateBatchDates(item.fecha_fabricacion ?? null, item.fecha_vencimiento);

        // Evita duplicar apertura para el mismo producto/sucursal/lote (cuando no hay detalle de compra).
        const existing = await manager.findOne(Batch, {
          where: {
            producto_id: item.producto_id,
            sucursal_id: dto.sucursal_id,
            numero_lote: item.numero_lote.trim(),
          } as any,
        });
        if (existing) {
          throw new BadRequestException(
            `Ya existe un lote "${item.numero_lote}" para el producto ${(product as any).codigo} en la sucursal seleccionada. Use ajuste si necesita corregir la cantidad.`,
          );
        }

        const costo = item.costo_unitario ?? ((product as any).ultimo_costo ? Number((product as any).ultimo_costo) : 0);
        const batch = manager.create(Batch, {
          detalle_compra_id: null,
          sucursal_id: dto.sucursal_id,
          producto_id: item.producto_id,
          numero_lote: item.numero_lote.trim(),
          fecha_fabricacion: item.fecha_fabricacion ? new Date(item.fecha_fabricacion) : null,
          fecha_vencimiento: new Date(item.fecha_vencimiento),
          cantidad_inicial: item.cantidad,
          cantidad_actual: item.cantidad,
          costo_unitario: Number(costo).toFixed(2),
          estado: 'DISPONIBLE',
        });

        let savedBatch: Batch;
        try {
          savedBatch = await manager.save(batch);
        } catch (err: any) {
          // Si la BD aún no permite detalle_compra_id NULL (migración no aplicada), dar mensaje claro.
          const msg = String(err?.message ?? err);
          if (msg.toLowerCase().includes('detalle_compra_id') || msg.toLowerCase().includes('null')) {
            throw new BadRequestException(
              'No se pudo registrar la apertura de inventario porque la base de datos aún exige detalle_compra_id en lotes. Aplique la migración database/migrations/2026-12-14-apertura-inventario.sql (no destructiva) en la BD de pruebas y reintente.',
            );
          }
          throw err;
        }

        const movement = manager.create(StockMovement, {
          sucursal_id: dto.sucursal_id,
          producto_id: item.producto_id,
          lote_id: savedBatch.id,
          usuario_id: dto.usuario_id ?? null,
          tipo: 'AJUSTE_POSITIVO',
          cantidad: item.cantidad,
          referencia_tipo: 'APERTURA_INVENTARIO',
          referencia_id: savedBatch.id,
          motivo,
        });
        await manager.save(movement);

        if (item.costo_unitario !== undefined && item.costo_unitario !== null) {
          (product as any).ultimo_costo = Number(item.costo_unitario).toFixed(2);
          if (!(product as any).costo_promedio) (product as any).costo_promedio = Number(item.costo_unitario).toFixed(2);
          await manager.save(product);
        }

        created.push(savedBatch);
      }

      return { ok: true, cantidad_lotes: created.length, lotes: created };
    });
  }

  async adjustStock(dto: AdjustStockDto) {
    return this.dataSource.transaction(async (manager) => {
      let batch: Batch | null = null;

      if (dto.lote_id) {
        batch = await manager.findOne(Batch, {
          where: { id: dto.lote_id } as any,
          lock: { mode: 'pessimistic_write' },
        });
        if (!batch) throw new NotFoundException('Lote no encontrado');
        if (Number(batch.sucursal_id) !== Number(dto.sucursal_id) || Number(batch.producto_id) !== Number(dto.producto_id)) {
          throw new BadRequestException('El lote no corresponde a la sucursal/producto indicado');
        }
        if (batch.estado === 'VENCIDO' || batch.estado === 'BLOQUEADO') {
          throw new BadRequestException('No se puede ajustar un lote vencido o bloqueado mediante ajuste normal');
        }
        if (batch.estado !== 'DISPONIBLE' && batch.estado !== 'AGOTADO') {
          throw new BadRequestException('Estado de lote no permitido para ajuste');
        }
      } else {
        // Compatibilidad: sin lote_id se mantiene selección automática FEFO (DISPONIBLE, no vencido)
        const batches = await manager.find(Batch, {
          where: { sucursal_id: dto.sucursal_id, producto_id: dto.producto_id, estado: 'DISPONIBLE', fecha_vencimiento: MoreThanOrEqual(new Date()) } as any,
          order: { fecha_vencimiento: 'ASC' },
          lock: { mode: 'pessimistic_write' },
        });
        if (batches.length === 0) {
          throw new BadRequestException('No hay lotes disponibles para ajustar en la sucursal/producto indicado');
        }
        batch = batches[0];
      }

      if (dto.tipo === 'AJUSTE_POSITIVO') {
        batch.cantidad_actual += dto.cantidad;
        if (batch.cantidad_actual > 0 && batch.estado === 'AGOTADO') {
          batch.estado = 'DISPONIBLE';
        }
      } else {
        if (batch.cantidad_actual < dto.cantidad) {
          throw new BadRequestException('Stock insuficiente para realizar el ajuste negativo');
        }
        batch.cantidad_actual -= dto.cantidad;
        if (batch.cantidad_actual === 0) batch.estado = 'AGOTADO';
      }

      await manager.save(batch);

      const movement = manager.create(StockMovement, {
        sucursal_id: dto.sucursal_id,
        producto_id: dto.producto_id,
        lote_id: batch.id,
        usuario_id: dto.usuario_id ?? null,
        tipo: dto.tipo,
        cantidad: dto.cantidad,
        motivo: dto.motivo ?? null,
      });
      await manager.save(movement);
      return batch;
    });
  }

  async expiringSoon(days = 90) {
    if (days === 90) {
      return dbQuery(this.dataSource, this.dbDialect, 'SELECT * FROM vista_productos_por_vencer');
    }
    const limit = new Date();
    limit.setDate(limit.getDate() + days);
    return this.batchRepo.find({
      where: { estado: 'DISPONIBLE', fecha_vencimiento: LessThanOrEqual(limit) } as any,
      order: { fecha_vencimiento: 'ASC' },
    });
  }

  async lowStock() {
    return dbQuery(this.dataSource, this.dbDialect, 'SELECT * FROM vista_alertas_stock_minimo');
  }

  async getStats(filters: { sucursalId?: number; desde?: string; hasta?: string }) {
    const params: any[] = [];
    const whereSucursal = filters.sucursalId ? 'AND l.sucursal_id = ?' : '';
    if (filters.sucursalId) params.push(filters.sucursalId);

    const whereSucursalMov = filters.sucursalId ? 'AND m.sucursal_id = ?' : '';
    const movParams: any[] = [];
    if (filters.sucursalId) movParams.push(filters.sucursalId);
    let movDate = '';
    if (filters.desde) { movDate += ' AND m.fecha_movimiento >= ?'; movParams.push(`${filters.desde} 00:00:00`); }
    if (filters.hasta) { movDate += ' AND m.fecha_movimiento <= ?'; movParams.push(`${filters.hasta} 23:59:59`); }

    let compraDate = '';
    const compraParams: any[] = [];
    if (filters.sucursalId) { compraDate += ' AND c.sucursal_id = ?'; compraParams.push(filters.sucursalId); }
    if (filters.desde) { compraDate += ' AND c.fecha_compra >= ?'; compraParams.push(`${filters.desde} 00:00:00`); }
    if (filters.hasta) { compraDate += ' AND c.fecha_compra <= ?'; compraParams.push(`${filters.hasta} 23:59:59`); }

    const totalsRows = await dbQuery<any[]>(
      this.dataSource,
      this.dbDialect,
      `SELECT
         COALESCE(SUM(CASE WHEN l.estado IN ('DISPONIBLE','AGOTADO','BLOQUEADO','VENCIDO') THEN l.cantidad_actual ELSE 0 END),0) AS total_unidades,
         COALESCE(SUM(CASE WHEN l.estado = 'DISPONIBLE' AND l.fecha_vencimiento >= CURRENT_DATE THEN l.cantidad_actual ELSE 0 END),0) AS unidades_disponibles,
         COALESCE(SUM(CASE WHEN l.estado = 'VENCIDO' OR (l.fecha_vencimiento < CURRENT_DATE AND l.cantidad_actual > 0) THEN 1 ELSE 0 END),0) AS lotes_vencidos,
         COALESCE(SUM(CASE WHEN l.estado = 'DISPONIBLE' AND l.fecha_vencimiento BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '30 days') AND l.cantidad_actual > 0 THEN 1 ELSE 0 END),0) AS lotes_por_vencer_30,
         COALESCE(SUM(CASE WHEN l.cantidad_actual > 0 THEN l.cantidad_actual * l.costo_unitario ELSE 0 END),0) AS valor_inventario
       FROM lotes_inventario l
       WHERE 1=1 ${whereSucursal}`,
      params,
    );
    const totals = (totalsRows as any[])?.[0];

    const productTotalsRows = await dbQuery<any[]>(
      this.dataSource,
      this.dbDialect,
      `SELECT COUNT(*) AS productos_activos FROM productos WHERE activo = TRUE`,
    );
    const productTotals = (productTotalsRows as any[])?.[0];

    // Agotados / stock bajo desde vista (respeta logica actual)
    const lowStockRows: any[] = await dbQuery<any[]>(
      this.dataSource,
      this.dbDialect,
      `SELECT * FROM vista_alertas_stock_minimo ${filters.sucursalId ? 'WHERE sucursal_id = ?' : ''}`,
      filters.sucursalId ? [filters.sucursalId] : [],
    );
    const stockRows: any[] = await dbQuery<any[]>(
      this.dataSource,
      this.dbDialect,
      `SELECT producto_id, codigo, producto, sucursal_id, sucursal, stock_disponible
       FROM vista_stock_disponible
       ${filters.sucursalId ? 'WHERE sucursal_id = ?' : ''}`,
      filters.sucursalId ? [filters.sucursalId] : [],
    );
    const agotados = stockRows.filter((r) => Number(r.stock_disponible) <= 0);

    const movimientos: any[] = await dbQuery<any[]>(
      this.dataSource,
      this.dbDialect,
      `SELECT m.tipo, COALESCE(SUM(m.cantidad),0) AS cantidad, COUNT(*) AS registros
       FROM movimientos_inventario m
       WHERE 1=1 ${whereSucursalMov} ${movDate}
       GROUP BY m.tipo
       ORDER BY m.tipo`,
      movParams,
    );

    const comprasPeriodoRows = await dbQuery<any[]>(
      this.dataSource,
      this.dbDialect,
      `SELECT COUNT(*) AS cantidad_compras, COALESCE(SUM(c.total),0) AS monto_total
       FROM compras c
       WHERE c.estado = 'REGISTRADA' ${compraDate}`,
      compraParams,
    );
    const comprasPeriodo = (comprasPeriodoRows as any[])?.[0];

    const porCategoria: any[] = await dbQuery<any[]>(
      this.dataSource,
      this.dbDialect,
      `SELECT cat.id AS categoria_id, cat.nombre AS categoria,
              COALESCE(SUM(CASE WHEN l.estado = 'DISPONIBLE' AND l.fecha_vencimiento >= CURRENT_DATE THEN l.cantidad_actual ELSE 0 END),0) AS unidades_disponibles,
              COALESCE(SUM(CASE WHEN l.cantidad_actual > 0 THEN l.cantidad_actual * l.costo_unitario ELSE 0 END),0) AS valor_inventario
       FROM categorias cat
       LEFT JOIN productos p ON p.categoria_id = cat.id AND p.activo = TRUE
       LEFT JOIN lotes_inventario l ON l.producto_id = p.id ${filters.sucursalId ? 'AND l.sucursal_id = ?' : ''}
       GROUP BY cat.id, cat.nombre
       ORDER BY unidades_disponibles DESC, cat.nombre ASC`,
      filters.sucursalId ? [filters.sucursalId] : [],
    );

    // Top por existencia (usa vista stock_disponible)
    const existenciaBase = stockRows
      .map((r) => ({
        producto_id: Number(r.producto_id),
        codigo: r.codigo,
        producto: r.producto,
        sucursal_id: Number(r.sucursal_id),
        sucursal: r.sucursal,
        stock_disponible: Number(r.stock_disponible ?? 0),
      }));
    const mayorExistencia = [...existenciaBase].sort((a, b) => b.stock_disponible - a.stock_disponible).slice(0, 10);
    const menorExistencia = [...existenciaBase]
      .filter((r) => r.stock_disponible > 0)
      .sort((a, b) => a.stock_disponible - b.stock_disponible)
      .slice(0, 10);

    return {
      filtros: {
        sucursal_id: filters.sucursalId ?? null,
        desde: filters.desde ?? null,
        hasta: filters.hasta ?? null,
      },
      kpis: {
        productos_activos: Number(productTotals?.productos_activos ?? 0),
        total_unidades: Number(totals?.total_unidades ?? 0),
        unidades_disponibles: Number(totals?.unidades_disponibles ?? 0),
        productos_agotados: agotados.length,
        productos_stock_bajo: lowStockRows.length,
        lotes_por_vencer_30_dias: Number(totals?.lotes_por_vencer_30 ?? 0),
        lotes_vencidos: Number(totals?.lotes_vencidos ?? 0),
        valor_inventario: Number(totals?.valor_inventario ?? 0),
        compras_periodo: Number(comprasPeriodo?.cantidad_compras ?? 0),
        monto_compras_periodo: Number(comprasPeriodo?.monto_total ?? 0),
      },
      movimientos_por_tipo: movimientos.map((m) => ({
        tipo: m.tipo,
        cantidad: Number(m.cantidad ?? 0),
        registros: Number(m.registros ?? 0),
      })),
      inventario_por_categoria: porCategoria.map((c) => ({
        categoria_id: Number(c.categoria_id),
        categoria: c.categoria,
        unidades_disponibles: Number(c.unidades_disponibles ?? 0),
        valor_inventario: Number(c.valor_inventario ?? 0),
      })),
      productos_mayor_existencia: mayorExistencia,
      productos_menor_existencia: menorExistencia,
      alertas_stock_bajo: lowStockRows,
      productos_agotados_detalle: agotados.slice(0, 50),
      notas: [
        'El valor de inventario se calcula con costo_unitario de lotes y cantidades actuales.',
        'El stock disponible usa la vista vista_stock_disponible (lotes DISPONIBLES no vencidos).',
        'Los indicadores de periodo aplican a movimientos y compras según los filtros enviados.',
      ],
    };
  }
}
