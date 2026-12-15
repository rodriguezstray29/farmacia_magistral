import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { CatalogService } from './catalog.service.js';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { UsersService } from '../users/users.service.js';

@Controller('categorias')
export class CategoriesController {
  constructor(private readonly service: CatalogService, private readonly usersService: UsersService) {}

  @Get()
  findAll(@Query('page') page = 1, @Query('limit') limit = 20, @Query('search') search?: string) {
    return this.service.findAllCategories(+page, +limit, search);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) { return this.service.findOneCategory(id); }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() dto: CreateCategoryDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new (await import('@nestjs/common')).ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.createCategory(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCategoryDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new (await import('@nestjs/common')).ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.updateCategory(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new (await import('@nestjs/common')).ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.removeCategory(id);
  }
}