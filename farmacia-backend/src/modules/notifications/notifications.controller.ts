import { Body, Controller, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { NotificationsService } from './notifications.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { CreateNotificationDto } from './dto/notification.dto.js';
import { UsersService } from '../users/users.service.js';

@Controller('notificaciones')
@UseGuards(JwtAuthGuard)
export class NotificationsController {
  constructor(
    private readonly service: NotificationsService,
    private readonly usersService: UsersService,
  ) {}

  private async isAdmin(req: any) {
    return req.user?.type === 'user' && (await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'));
  }

  @Post()
  async create(@Body() dto: CreateNotificationDto, @Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.create(dto);
  }

  @Get()
  async findAll(@Req() req: any) {
    if (!(await this.isAdmin(req))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.findAll();
  }

  @Get('usuario/:id')
  async byUser(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const isAdmin = await this.isAdmin(req);
    if (!isAdmin && !(req.user?.type === 'user' && req.user.sub === id)) {
      throw new ForbiddenException('No puede acceder a estas notificaciones');
    }
    return this.service.findByUser(id);
  }

  @Get('cliente/:id')
  async byCustomer(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const isAdmin = await this.isAdmin(req);
    if (!isAdmin && !(req.user?.type === 'customer' && req.user.sub === id)) {
      throw new ForbiddenException('No puede acceder a estas notificaciones');
    }
    return this.service.findByCustomer(id);
  }

  @Patch(':id/leer')
  async markRead(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    const isAdmin = await this.isAdmin(req);
    return this.service.markRead(id, { type: req.user?.type, sub: req.user?.sub, isAdmin });
  }
}

