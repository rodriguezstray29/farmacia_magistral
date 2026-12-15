import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('movimientos_inventario')
export class StockMovement {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'sucursal_id', type: 'bigint', unsigned: true })
  sucursal_id: number;

  @Column({ name: 'producto_id', type: 'bigint', unsigned: true })
  producto_id: number;

  @Column({ name: 'lote_id', type: 'bigint', unsigned: true, nullable: true })
  lote_id: number | null;

  @Column({ name: 'usuario_id', type: 'bigint', unsigned: true, nullable: true })
  usuario_id: number | null;

  @Column({ type: 'enum', enum: ['ENTRADA_COMPRA','SALIDA_VENTA','RESERVA','LIBERACION_RESERVA','AJUSTE_POSITIVO','AJUSTE_NEGATIVO','DEVOLUCION','VENCIMIENTO'] })
  tipo: string;

  @Column({ type: 'int', unsigned: true })
  cantidad: number;

  @Column({ name: 'referencia_tipo', type: 'varchar', length: 40, nullable: true })
  referencia_tipo: string | null;

  @Column({ name: 'referencia_id', type: 'bigint', unsigned: true, nullable: true })
  referencia_id: number | null;

  @Column({ type: 'varchar', length: 255, nullable: true })
  motivo: string | null;

  @Column({ name: 'fecha_movimiento', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_movimiento: Date;
}