import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuditLog } from './entities/audit-log.entity.js';

@Injectable()
export class AuditService {
  constructor(@InjectRepository(AuditLog) private readonly repo: Repository<AuditLog>) {}
  async log(dto: any) { return this.repo.save(this.repo.create(dto)); }
  async findAll() { return this.repo.find({ order: { fecha_evento: 'DESC' }, take: 100 }); }
}