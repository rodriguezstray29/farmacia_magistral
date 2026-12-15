import { Injectable, NotFoundException, BadRequestException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Receipt } from './entities/receipt.entity.js';
import { Sale } from '../sales/entities/sale.entity.js';

@Injectable()
export class ReceiptsService {
  constructor(
    @InjectRepository(Receipt) private readonly receiptRepo: Repository<Receipt>,
    @InjectRepository(Sale) private readonly saleRepo: Repository<Sale>,
  ) {}

  async saleBelongsToCustomer(ventaId: number, clienteId: number) {
    const s = await this.saleRepo.findOne({ where: { id: ventaId } });
    return !!s && s.cliente_id === clienteId;
  }

  async createFromSale(ventaId: number) {
    const sale = await this.saleRepo.findOne({ where: { id: ventaId } });
    if (!sale) throw new NotFoundException('Venta no encontrada');
    if (sale.estado !== 'COMPLETADA') {
      throw new BadRequestException('Solo se puede emitir comprobante para una venta completada');
    }

    const existing = await this.receiptRepo.findOne({ where: { venta_id: ventaId } });
    if (existing) throw new ConflictException('Ya existe comprobante para esta venta');

    const numero = `COMP-${ventaId}-${Date.now()}`;
    const r = this.receiptRepo.create({
      venta_id: ventaId,
      numero_comprobante: numero,
      tipo: 'COMPROBANTE_INTERNO',
      subtotal: sale.subtotal,
      descuento: sale.descuento,
      total: sale.total,
      estado: 'EMITIDO',
    });
    try {
      return await this.receiptRepo.save(r);
    } catch (e: any) {
      // PostgreSQL unique_violation
      if (e?.code === '23505') {
        throw new ConflictException('Ya existe comprobante para esta venta');
      }
      throw e;
    }
  }

  async findAll() { return this.receiptRepo.find({ order: { fecha_emision: 'DESC' } }); }
  async findBySale(ventaId: number) { return this.receiptRepo.find({ where: { venta_id: ventaId } }); }
  async findOne(id: number) {
    const r = await this.receiptRepo.findOne({ where: { id } });
    if (!r) throw new NotFoundException('Comprobante no encontrado');
    return r;
  }
}
