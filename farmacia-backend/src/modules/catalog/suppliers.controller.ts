import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { CatalogService } from './catalog.service.js';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard.js';
import { UsersService } from '../users/users.service.js';
import { ForbiddenException } from '@nestjs/common';

@Controller('proveedores')
export class SuppliersController {
  constructor(private readonly service: CatalogService, private readonly usersService: UsersService) {}

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  async findAll(@Req() req: any, @Query('page') page = 1, @Query('limit') limit = 20, @Query('search') search?: string, @Query('includeInactive') includeInactive?: string) {
    const isAdmin = req.user?.type === 'user' && await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR');
    const showInactive = isAdmin && (includeInactive === 'true' || includeInactive === '1');
    return this.service.findAllSuppliers(+page, +limit, search, showInactive);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOneSupplier(id); }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() dto: CreateSupplierDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.createSupplier(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateSupplierDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.updateSupplier(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.removeSupplier(id);
  }
}