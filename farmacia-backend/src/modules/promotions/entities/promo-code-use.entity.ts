import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('usos_codigos_promocion')
export class PromoCodeUse {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'codigo_promocional_id', type: 'bigint', unsigned: true })
  codigo_promocional_id: number;

  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true })
  cliente_id: number;

  @Column({ name: 'pedido_id', type: 'bigint', unsigned: true, nullable: true })
  pedido_id: number | null;

  @Column({ name: 'venta_id', type: 'bigint', unsigned: true, nullable: true })
  venta_id: number | null;

  @Column({ name: 'descuento_aplicado', type: 'decimal', precision: 12, scale: 2, default: 0 })
  descuento_aplicado: string;

  @Column({ name: 'fecha_uso', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_uso: Date;
}