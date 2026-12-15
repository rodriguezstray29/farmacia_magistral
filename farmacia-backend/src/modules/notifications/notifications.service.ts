import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Notification } from './entities/notification.entity.js';

@Injectable()
export class NotificationsService {
  constructor(@InjectRepository(Notification) private readonly repo: Repository<Notification>) {}

  async create(dto: any) {
    return this.repo.save(this.repo.create(dto));
  }

  async findAll() {
    return this.repo.find({ order: { fecha_creacion: 'DESC' } });
  }

  async findByUser(usuarioId: number) {
    return this.repo.find({ where: { usuario_id: usuarioId }, order: { fecha_creacion: 'DESC' } });
  }

  async findByCustomer(clienteId: number) {
    return this.repo.find({ where: { cliente_id: clienteId }, order: { fecha_creacion: 'DESC' } });
  }

  async markRead(id: number, actor?: { type: string; sub: number; isAdmin?: boolean }) {
    const n = await this.repo.findOne({ where: { id } });
    if (!n) throw new NotFoundException('Notificación no encontrada');
    if (actor && !actor.isAdmin) {
      const owns =
        (actor.type === 'user' && n.usuario_id === actor.sub) ||
        (actor.type === 'customer' && n.cliente_id === actor.sub);
      if (!owns) throw new ForbiddenException('No puede modificar esta notificación');
    }
    n.estado = 'LEIDA';
    n.fecha_envio = new Date();
    return this.repo.save(n);
  }
}
