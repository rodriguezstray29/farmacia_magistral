import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository, InjectDataSource } from '@nestjs/typeorm';
import { DataSource, Repository, MoreThanOrEqual, LessThanOrEqual } from 'typeorm';
import { dbQuery, getDbDialect } from '../../common/db/db-dialect.js';
import { Promotion } from './entities/promotion.entity.js';
import { PromotionProduct } from './entities/promotion-product.entity.js';
import { PromoCode } from './entities/promo-code.entity.js';
import { PromoCodeUse } from './entities/promo-code-use.entity.js';
import { PointsTransaction } from './entities/points-transaction.entity.js';
import { Customer } from '../customers/entities/customer.entity.js';
import { CreatePromotionDto, CreatePromoCodeDto, RedeemPointsDto } from './dto/promotion.dto.js';

@Injectable()
export class PromotionsService {
  private readonly dbDialect;

  constructor(
    @InjectRepository(Promotion) private readonly promoRepo: Repository<Promotion>,
    @InjectRepository(PromotionProduct) private readonly promoProdRepo: Repository<PromotionProduct>,
    @InjectRepository(PromoCode) private readonly codeRepo: Repository<PromoCode>,
    @InjectRepository(PromoCodeUse) private readonly useRepo: Repository<PromoCodeUse>,
    @InjectRepository(PointsTransaction) private readonly pointsRepo: Repository<PointsTransaction>,
    @InjectRepository(Customer) private readonly customerRepo: Repository<Customer>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  async findAllActive() {
    const now = new Date();
    return this.promoRepo.find({ where: { activo: true, fecha_inicio: LessThanOrEqual(now), fecha_fin: MoreThanOrEqual(now) } });
  }

  async findAllAdmin() {
    return this.promoRepo.find({ order: { id: 'DESC' } });
  }

  async findOne(id: number) {
    const p = await this.promoRepo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Promoción no encontrada');
    return p;
  }

  async create(dto: CreatePromotionDto) {
    if (new Date(dto.fecha_fin) < new Date(dto.fecha_inicio)) throw new BadRequestException('Fechas inválidas');
    return this.promoRepo.save(this.promoRepo.create({
      ...dto,
      fecha_inicio: new Date(dto.fecha_inicio),
      fecha_fin: new Date(dto.fecha_fin),
    }));
  }

  async update(id: number, dto: Partial<CreatePromotionDto>) {
    const p = await this.findOne(id);
    Object.assign(p, dto);
    if (dto.fecha_inicio) p.fecha_inicio = new Date(dto.fecha_inicio);
    if (dto.fecha_fin) p.fecha_fin = new Date(dto.fecha_fin);
    return this.promoRepo.save(p);
  }

  async deactivate(id: number) {
    const p = await this.findOne(id);
    p.activo = false;
    return this.promoRepo.save(p);
  }

  async activate(id: number) {
    const p = await this.findOne(id);
    p.activo = true;
    return this.promoRepo.save(p);
  }

  async associateProduct(promocionId: number, productoId: number) {
    const pp = this.promoProdRepo.create({ promocion_id: promocionId, producto_id: productoId });
    return this.promoProdRepo.save(pp);
  }

  // Promo codes
  async findAllCodes() {
    return this.codeRepo.find({ order: { id: 'DESC' } });
  }

  async findOneCode(id: number) {
    const code = await this.codeRepo.findOne({ where: { id } });
    if (!code) throw new NotFoundException('Código promocional no encontrado');
    return code;
  }

  async createCode(dto: CreatePromoCodeDto) {
    if (new Date(dto.fecha_fin) < new Date(dto.fecha_inicio)) throw new BadRequestException('Fechas inválidas');
    return this.codeRepo.save(this.codeRepo.create({
      ...dto,
      fecha_inicio: new Date(dto.fecha_inicio),
      fecha_fin: new Date(dto.fecha_fin),
    }));
  }

  async deactivateCode(id: number) {
    const code = await this.findOneCode(id);
    code.activo = false;
    return this.codeRepo.save(code);
  }

  async activateCode(id: number) {
    const code = await this.findOneCode(id);
    code.activo = true;
    return this.codeRepo.save(code);
  }

  async validateCode(codigo: string) {
    const code = await this.codeRepo.findOne({ where: { codigo } });
    if (!code || !code.activo) throw new BadRequestException('Código inválido o inactivo');
    const now = new Date();
    if (now < code.fecha_inicio || now > code.fecha_fin) throw new BadRequestException('Código fuera de vigencia');
    if (code.limite_usos !== null && code.usos_actuales >= code.limite_usos) throw new BadRequestException('Código agotado');
    const promo = await this.promoRepo.findOne({ where: { id: code.promocion_id } });
    if (!promo || !promo.activo) throw new BadRequestException('Promoción inactiva');
    const now2 = new Date();
    if (now2 < promo.fecha_inicio || now2 > promo.fecha_fin) throw new BadRequestException('Promoción fuera de vigencia');
    return { code, promo };
  }

  async useCode(codigo: string, clienteId: number, pedidoId?: number, ventaId?: number, descuento?: number) {
    const { code } = await this.validateCode(codigo);
    // avoid duplicate use per customer? check existing
    const existing = await this.useRepo.findOne({ where: { codigo_promocional_id: code.id, cliente_id: clienteId } });
    if (existing) throw new BadRequestException('Código ya utilizado por este cliente');
    code.usos_actuales += 1;
    await this.codeRepo.save(code);
    const use = this.useRepo.create({
      codigo_promocional_id: code.id,
      cliente_id: clienteId,
      pedido_id: pedidoId ?? null,
      venta_id: ventaId ?? null,
      descuento_aplicado: (descuento ?? 0).toFixed(2),
    });
    return this.useRepo.save(use);
  }

  // Points
  async getPoints(clienteId: number) {
    const c = await this.customerRepo.findOne({ where: { id: clienteId } });
    if (!c) throw new NotFoundException('Cliente no encontrado');
    return { puntos_disponibles: c.puntos_disponibles, puntos_acumulados: c.puntos_acumulados };
  }

  async pointsHistory(clienteId: number) {
    return this.pointsRepo.find({ where: { cliente_id: clienteId }, order: { fecha_movimiento: 'DESC' } });
  }

  async creditPoints(clienteId: number, ventaId: number, puntos: number, descripcion?: string) {
    if (puntos <= 0) throw new BadRequestException('Puntos inválidos');
    const exists = await this.pointsRepo.findOne({ where: { venta_id: ventaId, tipo: 'ACUMULACION' } });
    if (exists) throw new BadRequestException('Puntos ya acreditados para esta venta');
    return this.dataSource.transaction(async (manager) => {
      const c = await manager.findOne(Customer, { where: { id: clienteId } });
      if (!c) throw new NotFoundException('Cliente no encontrado');
      c.puntos_disponibles += puntos;
      c.puntos_acumulados += puntos;
      await manager.save(c);
      const tx = manager.create(PointsTransaction, {
        cliente_id: clienteId,
        venta_id: ventaId,
        tipo: 'ACUMULACION',
        puntos,
        descripcion: descripcion ?? 'Acumulación por compra',
      });
      return manager.save(tx);
    });
  }

  async redeemPoints(dto: RedeemPointsDto) {
    const rows: any[] = await dbQuery(this.dataSource, this.dbDialect, "SELECT valor FROM configuracion_sistema WHERE clave = 'PUNTOS_VALOR_CANJE'");
    const valorCanje = Number(rows?.[0]?.valor ?? 1);
    if (!Number.isFinite(valorCanje) || valorCanje <= 0) throw new BadRequestException('Configuración de canje inválida');
    return this.dataSource.transaction(async (manager) => {
      const c = await manager.findOne(Customer, { where: { id: dto.cliente_id } });
      if (!c) throw new NotFoundException('Cliente no encontrado');
      if (dto.puntos <= 0) throw new BadRequestException('Puntos inválidos');
      if (c.puntos_disponibles < dto.puntos) throw new BadRequestException('Puntos insuficientes');
      c.puntos_disponibles -= dto.puntos;
      await manager.save(c);
      const descuento = dto.puntos * valorCanje;
      const tx = manager.create(PointsTransaction, {
        cliente_id: dto.cliente_id,
        tipo: 'CANJE',
        puntos: -dto.puntos,
        descripcion: dto.descripcion ?? `Canje de puntos por ${descuento} Bs`,
      });
      const saved = await manager.save(tx);
      return { transaccion: saved, descuento };
    });
  }
}