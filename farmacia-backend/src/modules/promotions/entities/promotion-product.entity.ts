import { Column, Entity, PrimaryColumn } from 'typeorm';

@Entity('productos_promocion')
export class PromotionProduct {
  @PrimaryColumn({ name: 'promocion_id', type: 'bigint', unsigned: true })
  promocion_id: number;

  @PrimaryColumn({ name: 'producto_id', type: 'bigint', unsigned: true })
  producto_id: number;
}