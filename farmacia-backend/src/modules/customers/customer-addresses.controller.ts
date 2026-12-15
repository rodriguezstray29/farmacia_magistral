import { BadRequestException, Body, Controller, ForbiddenException, Get, Post, Req, UseGuards } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { dbQuery, getDbDialect } from '../../common/db/db-dialect.js';

type CreateAddressBody = {
  direccion?: string;
  referencia?: string;
  zona_delivery_id?: number;
  alias?: string;
  ciudad?: string;
};

@Controller('clientes')
@UseGuards(JwtAuthGuard)
export class CustomerAddressesController {
  private readonly dbDialect;

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  private getCustomerId(req: any): number {
    if (req.user?.type !== 'customer' || typeof req.user?.sub !== 'number') {
      throw new ForbiddenException('Solo un cliente autenticado puede acceder a sus direcciones');
    }
    return req.user.sub;
  }

  @Get('me/direcciones')
  async myAddresses(@Req() req: any) {
    const clienteId = this.getCustomerId(req);
    return dbQuery(
      this.dataSource,
      this.dbDialect,
      `SELECT d.id, d.cliente_id, d.zona_delivery_id, d.alias, d.direccion, d.referencia, d.ciudad, d.es_principal, d.activo,
              z.nombre AS zona_nombre, z.costo_delivery, z.sucursal_id
       FROM direcciones_clientes d
       LEFT JOIN zonas_entrega z ON z.id = d.zona_delivery_id
       WHERE d.cliente_id = ? AND d.activo = TRUE
       ORDER BY d.es_principal DESC, d.id DESC`,
      [clienteId],
    );
  }

  @Post('me/direcciones')
  async createMyAddress(@Req() req: any, @Body() body: CreateAddressBody) {
    const clienteId = this.getCustomerId(req);
    const direccion = String(body?.direccion ?? '').trim();
    const referencia = String(body?.referencia ?? '').trim() || null;
    const alias = String(body?.alias ?? '').trim() || null;
    const ciudad = String(body?.ciudad ?? 'La Paz').trim() || 'La Paz';
    const zonaId = body?.zona_delivery_id ? Number(body.zona_delivery_id) : null;

    if (!direccion) throw new BadRequestException('La dirección es obligatoria.');
    if (direccion.length > 255) throw new BadRequestException('La dirección es demasiado larga.');
    if (zonaId !== null) {
      const zones = await dbQuery<any[]>(this.dataSource, this.dbDialect, 'SELECT id, activo FROM zonas_entrega WHERE id = ? LIMIT 1', [zonaId]);
      if (!zones.length || !Boolean((zones[0] as any).activo)) throw new BadRequestException('La zona de delivery no es válida.');
    }

    const insertSql = `INSERT INTO direcciones_clientes (cliente_id, zona_delivery_id, alias, direccion, referencia, ciudad, es_principal, activo)
       VALUES (?, ?, ?, ?, ?, ?, 0, 1)${this.dbDialect === 'postgres' ? ' RETURNING id' : ''}`;
    const result: any = await dbQuery<any>(this.dataSource, this.dbDialect, insertSql, [clienteId, zonaId, alias, direccion, referencia, ciudad]);

    let insertId = 0;
    if (this.dbDialect === 'postgres') {
      const row = Array.isArray(result) ? result[0] : result;
      insertId = Number(row?.id ?? 0);
    } else {
      insertId = Number(result?.insertId ?? 0);
    }

    const rows = await dbQuery<any[]>(
      this.dataSource,
      this.dbDialect,
      `SELECT d.id, d.cliente_id, d.zona_delivery_id, d.alias, d.direccion, d.referencia, d.ciudad, d.es_principal, d.activo,
              z.nombre AS zona_nombre, z.costo_delivery, z.sucursal_id
       FROM direcciones_clientes d
       LEFT JOIN zonas_entrega z ON z.id = d.zona_delivery_id
       WHERE d.id = ? LIMIT 1`,
      [insertId],
    );
    return rows[0] ?? { id: insertId };
  }
}
