import { Body, Controller, Delete, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { UsersService } from './users.service.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

@Controller('users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async findAll(@Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) {
      throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    }
    return this.usersService.findAll();
  }

  @Get(':id')
  async findOne(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (req.user.type !== 'user' || (req.user.sub !== id && !(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR')))) {
      throw new ForbiddenException('Acceso denegado');
    }
    return this.usersService.findOne(id);
  }

  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateUserDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) {
      throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    }
    return this.usersService.update(id, dto);
  }

  @Post(':id/roles/:roleId')
  async assignRole(@Param('id', ParseIntPipe) id: number, @Param('roleId', ParseIntPipe) roleId: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) {
      throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    }
    return this.usersService.assignRole(id, roleId);
  }

  @Delete(':id/roles/:roleId')
  async removeRole(@Param('id', ParseIntPipe) id: number, @Param('roleId', ParseIntPipe) roleId: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) {
      throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    }
    return this.usersService.removeRole(id, roleId);
  }

  @Patch(':id/deactivate')
  async deactivate(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) {
      throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    }
    return this.usersService.deactivate(id);
  }

  @Patch(':id/activate')
  async activate(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) {
      throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    }
    return this.usersService.activate(id);
  }
}
