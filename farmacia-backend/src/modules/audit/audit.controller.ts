import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuditService } from './audit.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../common/guards/roles.guard.js';
import { Roles } from '../../common/decorators/roles.decorator.js';
import { CreateAuditLogDto } from './dto/audit.dto.js';

@Controller('auditoria')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMINISTRADOR')
export class AuditController {
  constructor(private readonly service: AuditService) {}

  @Post()
  log(@Body() dto: CreateAuditLogDto, @Req() req: any) {
    if (req.user?.type === 'user') dto.usuario_id = req.user.sub;
    if (req.user?.type === 'customer') dto.cliente_id = req.user.sub;
    return this.service.log(dto);
  }

  @Get()
  findAll() {
    return this.service.findAll();
  }
}

