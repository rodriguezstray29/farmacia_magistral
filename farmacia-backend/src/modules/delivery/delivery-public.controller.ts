import { Controller, Get, Query } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { dbQuery, getDbDialect } from '../../common/db/db-dialect.js';

@Controller('zonas-entrega')
export class DeliveryPublicController {
  private readonly dbDialect;

  constructor(@InjectDataSource() private readonly dataSource: DataSource) {
    this.dbDialect = getDbDialect(this.dataSource);
  }

  @Get()
  async findActive(@Query('sucursalId') sucursalId?: string) {
    const params: any[] = [];
    let where = 'WHERE activo = TRUE';
    if (sucursalId && Number(sucursalId) > 0) {
      where += ' AND sucursal_id = ?';
      params.push(Number(sucursalId));
    }
    return dbQuery(
      this.dataSource,
      this.dbDialect,
      `SELECT id, sucursal_id, nombre, descripcion, costo_delivery, tiempo_estimado_min, activo
       FROM zonas_entrega ${where} ORDER BY nombre ASC`,
      params,
    );
  }
}
