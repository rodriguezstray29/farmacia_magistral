import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('pedidos')
export class Order {
  @PrimaryGeneratedColumn({ type: 'bigint', unsigned: true })
  id: number;

  @Column({ name: 'codigo_pedido', type: 'varchar', length: 40, unique: true })
  codigo_pedido: string;

  @Column({ name: 'cliente_id', type: 'bigint', unsigned: true })
  cliente_id: number;

  @Column({ name: 'sucursal_id', type: 'bigint', unsigned: true })
  sucursal_id: number;

  @Column({ name: 'direccion_id', type: 'bigint', unsigned: true, nullable: true })
  direccion_id: number | null;

  @Column({ name: 'zona_delivery_id', type: 'bigint', unsigned: true, nullable: true })
  zona_delivery_id: number | null;

  @Column({ name: 'tipo_entrega', type: 'enum', enum: ['DELIVERY', 'RETIRO_SUCURSAL'] })
  tipo_entrega: string;

  @Column({ type: 'enum', enum: ['PENDIENTE','RESERVADO','CONFIRMADO','EN_PREPARACION','LISTO_PARA_RETIRO','EN_CAMINO','ENTREGADO','CANCELADO','VENCIDO'], default: 'PENDIENTE' })
  estado: string;

  @Column({ name: 'momento_pago', type: 'enum', enum: ['AL_PEDIR','AL_RETIRAR','AL_RECIBIR'], default: 'AL_PEDIR' })
  momento_pago: string;

  @Column({ name: 'fecha_pedido', type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  fecha_pedido: Date;

  @Column({ name: 'fecha_reserva_hasta', type: 'timestamp', nullable: true })
  fecha_reserva_hasta: Date | null;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  subtotal: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  descuento: string;

  @Column({ name: 'costo_delivery', type: 'decimal', precision: 12, scale: 2, default: 0 })
  costo_delivery: string;

  @Column({ type: 'decimal', precision: 12, scale: 2, default: 0 })
  total: string;

  @Column({ name: 'codigo_promocional_id', type: 'bigint', unsigned: true, nullable: true })
  codigo_promocional_id: number | null;

  @Column({ type: 'text', nullable: true })
  observaciones: string | null;

  @Column({ name: 'entrega_nombre', type: 'varchar', length: 150, nullable: true })
  entrega_nombre: string | null;

  @Column({ name: 'entrega_telefono', type: 'varchar', length: 30, nullable: true })
  entrega_telefono: string | null;

  @Column({ name: 'entrega_direccion', type: 'text', nullable: true })
  entrega_direccion: string | null;

  @Column({ name: 'entrega_referencia', type: 'varchar', length: 255, nullable: true })
  entrega_referencia: string | null;
}