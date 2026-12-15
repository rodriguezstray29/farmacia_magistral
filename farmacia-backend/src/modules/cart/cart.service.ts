import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { dbQuery, getDbDialect } from '../../common/db/db-dialect.js';
import { Cart } from './entities/cart.entity.js';
import { CartDetail } from './entities/cart-detail.entity.js';
import { Product } from '../catalog/entities/product.entity.js';
import { AddToCartDto, UpdateCartQtyDto } from './dto/cart.dto.js';

@Injectable()
export class CartService {
  private readonly dbDialect;

  constructor(
    @InjectRepository(Cart) private readonly cartRepo: Repository<Cart>,
    @InjectRepository(CartDetail) private readonly detailRepo: Repository<CartDetail>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  async getOrCreateCart(clienteId: number, sucursalId: number) {
    let cart = await this.cartRepo.findOne({ where: { cliente_id: clienteId, sucursal_id: sucursalId, estado: 'ACTIVO' } });
    if (!cart) {
      cart = this.cartRepo.create({ cliente_id: clienteId, sucursal_id: sucursalId, estado: 'ACTIVO' });
      cart = await this.cartRepo.save(cart);
    }
    return cart;
  }

  private async getStockDisponible(productoId: number, sucursalId: number): Promise<number> {
    const rows: Array<{ stock_disponible: number | string | null }> = await dbQuery(
      this.dataSource,
      this.dbDialect,
      `SELECT stock_disponible
       FROM vista_stock_disponible
       WHERE sucursal_id = ? AND producto_id = ?
       LIMIT 1`,
      [sucursalId, productoId],
    );
    const value = Number(rows?.[0]?.stock_disponible ?? 0);
    return Number.isFinite(value) && value > 0 ? value : 0;
  }

  private async getActiveProductOrThrow(productoId: number): Promise<Product> {
    const product = await this.productRepo.findOne({ where: { id: productoId } as any });
    if (!product) throw new NotFoundException('Producto no encontrado');
    if ((product as any).activo === false) {
      throw new BadRequestException('El producto no está disponible');
    }
    return product;
  }

  private async ensureStockAvailable(params: { producto: Product; sucursalId: number; cantidadSolicitada: number }) {
    const { producto, sucursalId, cantidadSolicitada } = params;
    const disponible = await this.getStockDisponible(Number((producto as any).id), sucursalId);
    if (cantidadSolicitada > disponible) {
      const nombre = (producto as any).nombre ? String((producto as any).nombre) : 'Producto';
      throw new BadRequestException(
        disponible > 0
          ? `Stock insuficiente para "${nombre}". Disponible: ${disponible}, solicitado: ${cantidadSolicitada}.`
          : `"${nombre}" no tiene stock disponible en este momento.`,
      );
    }
  }

  async getCart(clienteId: number) {
    const cart = await this.cartRepo.findOne({ where: { cliente_id: clienteId, estado: 'ACTIVO' } });
    if (!cart) return null;
    const details = await this.detailRepo.find({ where: { carrito_id: cart.id } });
    const items = [];
    let total = 0;
    for (const d of details) {
      const p = await this.productRepo.findOne({ where: { id: d.producto_id } });
      const subtotal = Number(p?.precio_venta ?? 0) * d.cantidad;
      total += subtotal;
      items.push({ ...d, producto: p, subtotal });
    }
    return { cart, items, total };
  }

  async addItem(dto: AddToCartDto) {
    if (!dto.cliente_id) throw new BadRequestException('Cliente no especificado');
    const cart = await this.getOrCreateCart(dto.cliente_id, dto.sucursal_id);
    const product = await this.getActiveProductOrThrow(dto.producto_id);

    let detail = await this.detailRepo.findOne({ where: { carrito_id: cart.id, producto_id: dto.producto_id } });
    const cantidadActual = detail?.cantidad ?? 0;
    const cantidadSolicitada = cantidadActual + dto.cantidad;

    await this.ensureStockAvailable({
      producto: product,
      sucursalId: Number(cart.sucursal_id),
      cantidadSolicitada,
    });

    if (detail) {
      detail.cantidad = cantidadSolicitada;
      await this.detailRepo.save(detail);
    } else {
      detail = this.detailRepo.create({ carrito_id: cart.id, producto_id: dto.producto_id, cantidad: dto.cantidad });
      await this.detailRepo.save(detail);
    }
    return detail;
  }

  async updateQty(cartDetailId: number, dto: UpdateCartQtyDto, clienteId?: number) {
    const detail = await this.detailRepo.findOne({ where: { id: cartDetailId } });
    if (!detail) throw new NotFoundException('Item no encontrado');
    if (!clienteId) throw new ForbiddenException('No puede modificar este carrito');
    const cart = await this.cartRepo.findOne({ where: { id: detail.carrito_id } });
    if (!cart || cart.cliente_id !== clienteId) throw new ForbiddenException('No puede modificar este carrito');
    if (cart.estado !== 'ACTIVO') throw new BadRequestException('El carrito ya no está activo');

    const product = await this.getActiveProductOrThrow(detail.producto_id);
    await this.ensureStockAvailable({
      producto: product,
      sucursalId: Number(cart.sucursal_id),
      cantidadSolicitada: dto.cantidad,
    });

    detail.cantidad = dto.cantidad;
    return this.detailRepo.save(detail);
  }

  async removeItem(cartDetailId: number, clienteId?: number) {
    const detail = await this.detailRepo.findOne({ where: { id: cartDetailId } });
    if (!detail) throw new NotFoundException('Item no encontrado');
    if (!clienteId) throw new ForbiddenException('No puede modificar este carrito');
    const cart = await this.cartRepo.findOne({ where: { id: detail.carrito_id } });
    if (!cart || cart.cliente_id !== clienteId) throw new ForbiddenException('No puede modificar este carrito');
    await this.detailRepo.delete(cartDetailId);
    return { ok: true };
  }
}
