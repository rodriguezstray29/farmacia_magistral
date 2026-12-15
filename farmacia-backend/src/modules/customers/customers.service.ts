import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Not, Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';
import { Customer } from './entities/customer.entity.js';
import { CreateCustomerAdminDto, UpdateCustomerAdminDto } from './dto/customer.dto.js';

type PublicCustomer = Omit<Customer, 'hash_contrasena'>;

@Injectable()
export class CustomersService {
  constructor(
    @InjectRepository(Customer) private readonly customerRepo: Repository<Customer>,
  ) {}

  private toPublicCustomer(customer: Customer): PublicCustomer {
    const { hash_contrasena, ...publicCustomer } = customer;
    return publicCustomer;
  }

  private normalizeEmail(email?: string | null): string | null {
    const value = email?.trim();
    return value ? value.toLowerCase() : null;
  }

  private async ensureUniqueCi(ci: string, excludeId?: number): Promise<void> {
    const where = excludeId ? { ci, id: Not(excludeId) } : { ci };
    const exists = await this.customerRepo.findOne({ where });
    if (exists) throw new ConflictException('El CI ya está registrado');
  }

  private async ensureUniqueEmail(email: string | null, excludeId?: number): Promise<void> {
    if (!email) return;
    const where = excludeId ? { correo_electronico: email, id: Not(excludeId) } : { correo_electronico: email };
    const exists = await this.customerRepo.findOne({ where });
    if (exists) throw new ConflictException('El correo electrónico ya está registrado');
  }

  async findAll(): Promise<PublicCustomer[]> {
    const customers = await this.customerRepo.find({ order: { id: 'DESC' } });
    return customers.map((customer) => this.toPublicCustomer(customer));
  }

  async findOne(id: number): Promise<PublicCustomer> {
    const customer = await this.customerRepo.findOne({ where: { id } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    return this.toPublicCustomer(customer);
  }

  async create(dto: CreateCustomerAdminDto): Promise<PublicCustomer> {
    const ci = dto.ci.trim();
    const correo = this.normalizeEmail(dto.correo_electronico);
    await this.ensureUniqueCi(ci);
    await this.ensureUniqueEmail(correo);

    // La tabla clientes exige hash_contrasena; se genera un hash aleatorio no expuesto.
    // No se modifica el flujo de autenticación existente.
    const randomSecret = randomBytes(32).toString('hex');
    const hash = await bcrypt.hash(randomSecret, 10);

    const customer = this.customerRepo.create({
      ci,
      nombre_completo: dto.nombre_completo.trim(),
      correo_electronico: correo,
      telefono: dto.telefono.trim(),
      hash_contrasena: hash,
      activo: dto.activo ?? true,
      acepta_notificaciones: dto.acepta_notificaciones ?? true,
    });

    const saved = await this.customerRepo.save(customer);
    return this.toPublicCustomer(saved);
  }

  async update(id: number, dto: UpdateCustomerAdminDto): Promise<PublicCustomer> {
    const customer = await this.customerRepo.findOne({ where: { id } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');

    if (dto.ci !== undefined) {
      const ci = dto.ci.trim();
      await this.ensureUniqueCi(ci, id);
      customer.ci = ci;
    }
    if (dto.nombre_completo !== undefined) customer.nombre_completo = dto.nombre_completo.trim();
    if (dto.correo_electronico !== undefined) {
      const correo = this.normalizeEmail(dto.correo_electronico);
      await this.ensureUniqueEmail(correo, id);
      customer.correo_electronico = correo;
    }
    if (dto.telefono !== undefined) customer.telefono = dto.telefono.trim();
    if (dto.activo !== undefined) customer.activo = dto.activo;
    if (dto.acepta_notificaciones !== undefined) customer.acepta_notificaciones = dto.acepta_notificaciones;

    const saved = await this.customerRepo.save(customer);
    return this.toPublicCustomer(saved);
  }

  async deactivate(id: number): Promise<PublicCustomer> {
    const customer = await this.customerRepo.findOne({ where: { id } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    customer.activo = false;
    return this.toPublicCustomer(await this.customerRepo.save(customer));
  }

  async activate(id: number): Promise<PublicCustomer> {
    const customer = await this.customerRepo.findOne({ where: { id } });
    if (!customer) throw new NotFoundException('Cliente no encontrado');
    customer.activo = true;
    return this.toPublicCustomer(await this.customerRepo.save(customer));
  }
}
