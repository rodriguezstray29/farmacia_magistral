import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, ILike, Repository } from 'typeorm';
import { dbQuery, getDbDialect, inPlaceholders } from '../../common/db/db-dialect.js';
import { Category } from './entities/category.entity.js';
import { Supplier } from './entities/supplier.entity.js';
import { Product } from './entities/product.entity.js';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto.js';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto.js';

@Injectable()
export class CatalogService {
  private readonly logger = new Logger(CatalogService.name);
  private readonly dbDialect;

  constructor(
    @InjectRepository(Category) private readonly categoryRepo: Repository<Category>,
    @InjectRepository(Supplier) private readonly supplierRepo: Repository<Supplier>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  private sanitizeProduct<T extends Partial<Product>>(product: T, includeCosts: boolean): T {
    if (includeCosts) return product;
    const { ultimo_costo, costo_promedio, ...publicProduct } = product as any;
    return publicProduct as T;
  }

  private sanitizeProducts<T extends Partial<Product>>(products: T[], includeCosts: boolean): T[] {
    return products.map((p) => this.sanitizeProduct(p, includeCosts));
  }

  private async resolvePublicCatalogBranchId(): Promise<number | null> {
    const configured = Number(process.env.PUBLIC_CATALOG_BRANCH_ID ?? process.env.SUCURSAL_PRINCIPAL_ID ?? '');
    if (Number.isInteger(configured) && configured > 0) return configured;

    const rows: Array<{ id: number | string }> = await dbQuery(
      this.dataSource,
      this.dbDialect,
      `SELECT id FROM sucursales WHERE activo = TRUE ORDER BY id ASC LIMIT 1`,
    );
    if (!rows.length) return null;
    const id = Number(rows[0].id);
    return Number.isInteger(id) && id > 0 ? id : null;
  }

  async getPublicCatalogBranch() {
    const id = await this.resolvePublicCatalogBranchId();
    if (!id) return null;
    const rows: Array<{ id: number | string; nombre: string; direccion: string | null; ciudad: string | null; activo: number | boolean }> = await dbQuery(
      this.dataSource,
      this.dbDialect,
      `SELECT id, nombre, direccion, ciudad, activo FROM sucursales WHERE id = ? LIMIT 1`,
      [id],
    );
    const row = rows[0];
    if (!row) return { id, nombre: null, direccion: null, ciudad: null, activo: true };
    return {
      id: Number(row.id),
      nombre: row.nombre ?? null,
      direccion: row.direccion ?? null,
      ciudad: row.ciudad ?? null,
      activo: Boolean(row.activo),
    };
  }

  private async getStockDisponibleMap(productIds: number[], sucursalId: number | null): Promise<Map<number, number>> {
    const map = new Map<number, number>();
    if (!sucursalId || productIds.length === 0) return map;

    const placeholders = inPlaceholders(this.dbDialect, productIds, 2);
    const rows: Array<{ producto_id: number | string; stock_disponible: number | string | null }> = await dbQuery(
      this.dataSource,
      this.dbDialect,
      `SELECT producto_id, stock_disponible
       FROM vista_stock_disponible
       WHERE sucursal_id = ? AND producto_id IN (${placeholders})`,
      [sucursalId, ...productIds],
    );

    for (const row of rows) {
      const pid = Number(row.producto_id);
      const stock = Number(row.stock_disponible ?? 0);
      map.set(pid, Number.isFinite(stock) && stock > 0 ? stock : 0);
    }
    return map;
  }

  private async attachPublicStock<T extends Partial<Product>>(products: T[]): Promise<Array<T & { stock_disponible: number }>> {
    const ids = products.map((p: any) => Number(p.id)).filter((n) => Number.isInteger(n) && n > 0);
    try {
      const branchId = await this.resolvePublicCatalogBranchId();
      const stockMap = await this.getStockDisponibleMap(ids, branchId);
      return products.map((p: any) => ({
        ...p,
        stock_disponible: stockMap.get(Number(p.id)) ?? 0,
      }));
    } catch (error) {
      // Si falla la consulta de stock, no exponer disponibilidad ficticia como "en stock".
      this.logger.error('No se pudo calcular stock público del catálogo; se devolverá stock_disponible=0.', error instanceof Error ? error.stack : String(error));
      return products.map((p: any) => ({ ...p, stock_disponible: 0 }));
    }
  }

  // Categories
  async findAllCategories(page = 1, limit = 20, search?: string) {
    const where: any = { activo: true };
    if (search) where.nombre = ILike(`%${search}%`);
    const [data, total] = await this.categoryRepo.findAndCount({ where, skip: (page - 1) * limit, take: limit, order: { id: 'ASC' } });
    return { data, total, page, limit };
  }
  async findOneCategory(id: number) {
    const c = await this.categoryRepo.findOne({ where: { id } });
    if (!c) throw new NotFoundException('Categoría no encontrada');
    return c;
  }
  async createCategory(dto: CreateCategoryDto) { return this.categoryRepo.save(this.categoryRepo.create(dto)); }
  async updateCategory(id: number, dto: UpdateCategoryDto) {
    const c = await this.findOneCategory(id);
    Object.assign(c, dto);
    return this.categoryRepo.save(c);
  }
  async removeCategory(id: number) {
    const c = await this.findOneCategory(id);
    c.activo = false;
    return this.categoryRepo.save(c);
  }

  // Suppliers
  async findAllSuppliers(page = 1, limit = 20, search?: string, includeInactive = false) {
    const where: any = {};
    if (!includeInactive) where.activo = true;
    if (search) where.nombre = ILike(`%${search}%`);
    const [data, total] = await this.supplierRepo.findAndCount({ where, skip: (page - 1) * limit, take: limit, order: { id: 'ASC' } });
    return { data, total, page, limit };
  }
  async findOneSupplier(id: number) {
    const s = await this.supplierRepo.findOne({ where: { id } });
    if (!s) throw new NotFoundException('Proveedor no encontrado');
    return s;
  }
  async createSupplier(dto: CreateSupplierDto) { return this.supplierRepo.save(this.supplierRepo.create(dto)); }
  async updateSupplier(id: number, dto: UpdateSupplierDto) {
    const s = await this.findOneSupplier(id);
    Object.assign(s, dto);
    return this.supplierRepo.save(s);
  }
  async removeSupplier(id: number) {
    const s = await this.findOneSupplier(id);
    s.activo = false;
    return this.supplierRepo.save(s);
  }

  // Products
  async findAllProducts(page = 1, limit = 20, search?: string, categoriaId?: number, includeCosts = false, includeInactive = false) {
    const where: any = {};
    if (!includeInactive) where.activo = true;
    if (search) where.nombre = ILike(`%${search}%`);
    if (categoriaId) where.categoria_id = categoriaId;
    const [data, total] = await this.productRepo.findAndCount({ where, skip: (page - 1) * limit, take: limit, order: { id: 'ASC' } });
    const sanitized = this.sanitizeProducts(data, includeCosts);
    const withStock = await this.attachPublicStock(sanitized as any[]);
    return { data: withStock, total, page, limit };
  }
  async findOneProduct(id: number, includeCosts = false) {
    const p = await this.productRepo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Producto no encontrado');
    const sanitized = this.sanitizeProduct(p, includeCosts);
    const [withStock] = await this.attachPublicStock([sanitized as any]);
    return withStock;
  }
  async createProduct(dto: CreateProductDto) { return this.productRepo.save(this.productRepo.create(dto)); }
  async updateProduct(id: number, dto: UpdateProductDto) {
    const p = await this.productRepo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Producto no encontrado');
    Object.assign(p, dto);
    return this.productRepo.save(p);
  }
  async removeProduct(id: number) {
    const p = await this.productRepo.findOne({ where: { id } });
    if (!p) throw new NotFoundException('Producto no encontrado');
    p.activo = false;
    return this.productRepo.save(p);
  }
  async findByCategory(categoriaId: number, includeCosts = false) {
    const products = await this.productRepo.find({ where: { categoria_id: categoriaId, activo: true } });
    const sanitized = this.sanitizeProducts(products, includeCosts);
    return this.attachPublicStock(sanitized as any[]);
  }
}
