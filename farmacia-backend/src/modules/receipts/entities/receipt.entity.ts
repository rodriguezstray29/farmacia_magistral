import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('comprobantes')
export class Receipt {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'venta_id', type: 'bigint', unsigned: true })
  venta_id: number;

  @Column({ name: 'numero_comprobante', type: 'varchar', length: 60, unique: true })
  numero_comprobante: string;

  @Column({ type: 'enum', enum: ['COMPROBANTE_INTERNO','RECIBO','NOTA_VENTA'], default: 'COMPROBANTE_INTERNO' })
  tipo: string;

  @Column({ name: 'nit_cliente', type: 'varchar', length: 30, nullable: true })
  nit_cliente: string | null;

  @Column({ name: 'razon_social', type: 'varchar', length: 180, nullable: true })
  razon_social: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  subtotal: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  descuento: string;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  total: string;

  @Column({ name: 'fecha_emision', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_emision: Date;

  @Column({ name: 'archivo_url', type: 'varchar', length: 500, nullable: true })
  archivo_url: string | null;

  @Column({ type: 'enum', enum: ['BORRADOR','EMITIDO','ANULADO','ERROR_EMISION'], default: 'EMITIDO' })
  estado: string;
}