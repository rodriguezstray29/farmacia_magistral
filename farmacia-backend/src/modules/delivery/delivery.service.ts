import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { DeliveryAssignment } from './entities/delivery-assignment.entity.js';
import { DeliveryEvent } from './entities/delivery-event.entity.js';
import { Order } from '../orders/entities/order.entity.js';
import { CreateAssignmentDto, AddEventDto } from './dto/delivery.dto.js';

@Injectable()
export class DeliveryService {
  constructor(
    @InjectRepository(DeliveryAssignment) private readonly assignmentRepo: Repository<DeliveryAssignment>,
    @InjectRepository(DeliveryEvent) private readonly eventRepo: Repository<DeliveryEvent>,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  async assign(dto: CreateAssignmentDto) {
    const order = await this.dataSource.getRepository(Order).findOne({ where: { id: dto.pedido_id } });
    if (!order) throw new NotFoundException('Pedido no encontrado');
    if (order.tipo_entrega !== 'DELIVERY') {
      throw new BadRequestException('Solo los pedidos con entrega DELIVERY pueden tener asignación de entrega');
    }

    const a = this.assignmentRepo.create({
      pedido_id: dto.pedido_id,
      usuario_id: dto.usuario_id ?? null,
      estado: 'ASIGNADO',
      receptor_nombre: dto.receptor_nombre ?? null,
      observaciones: dto.observaciones ?? null,
    });
    return this.assignmentRepo.save(a);
  }

  private readonly deliveryTransitions: Record<string, string[]> = {
    ASIGNADO: ['EN_CAMINO', 'CANCELADO', 'NO_ENTREGADO'],
    EN_CAMINO: ['ENTREGADO', 'NO_ENTREGADO', 'CANCELADO'],
    ENTREGADO: [],
    NO_ENTREGADO: ['EN_CAMINO', 'CANCELADO'],
    CANCELADO: [],
  };

  async addEvent(dto: AddEventDto) {
    const a = await this.assignmentRepo.findOne({ where: { id: dto.asignacion_id } });
    if (!a) throw new NotFoundException('Asignación no encontrada');
    if (!this.deliveryTransitions[a.estado]?.includes(dto.estado)) {
      throw new BadRequestException(`Transición inválida de ${a.estado} a ${dto.estado}`);
    }
    a.estado = dto.estado as any;
    if (dto.estado === 'ENTREGADO') a.fecha_entrega = new Date();
    await this.assignmentRepo.save(a);
    const ev = this.eventRepo.create({
      asignacion_id: dto.asignacion_id,
      usuario_id: dto.usuario_id ?? null,
      estado: dto.estado,
      detalle: dto.detalle ?? null,
    });
    return this.eventRepo.save(ev);
  }

  async findByOrder(pedidoId: number) {
    return this.assignmentRepo.find({ where: { pedido_id: pedidoId } });
  }

  async findEvents(asignacionId: number) {
    return this.eventRepo.find({ where: { asignacion_id: asignacionId }, order: { fecha_evento: 'ASC' } });
  }
}