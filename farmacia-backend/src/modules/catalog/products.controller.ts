import { BadRequestException, Body, Controller, DefaultValuePipe, Delete, ForbiddenException, Get, Param, ParseIntPipe, Patch, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ApiQuery } from '@nestjs/swagger';
import type { Request } from 'express';
import { CatalogService } from './catalog.service.js';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto.js';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import { OptionalJwtAuthGuard } from '../../common/guards/optional-jwt-auth.guard.js';
import { UsersService } from '../users/users.service.js';

@Controller('productos')
export class ProductsController {
  constructor(
    private readonly service: CatalogService,
    private readonly usersService: UsersService,
  ) {}

  private async canViewProductCosts(req: Request & { user?: { sub?: number; type?: string } }): Promise<boolean> {
    const user = req.user;
    if (user?.type !== 'user' || typeof user.sub !== 'number') return false;
    return this.usersService.hasRole(user.sub, 'ADMINISTRADOR');
  }

  @Get()
  @UseGuards(OptionalJwtAuthGuard)
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1, description: 'Página (entero positivo). Por defecto 1.' })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20, description: 'Límite por página (entero positivo, máximo 100). Por defecto 20.' })
  @ApiQuery({ name: 'search', required: false, type: String, description: 'Texto de búsqueda opcional por nombre.' })
  @ApiQuery({ name: 'categoriaId', required: false, type: Number, description: 'ID de categoría (entero positivo) opcional.' })
  @ApiQuery({ name: 'includeInactive', required: false, type: Boolean, description: 'Solo admin: incluye productos inactivos cuando es true.' })
  async findAll(
    @Req() req: Request & { user?: { sub?: number; type?: string } },
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number = 1,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number = 20,
    @Query('search') search?: string,
    @Query('categoriaId') categoriaId?: string,
    @Query('includeInactive') includeInactive?: string,
  ) {
    if (page < 1) throw new BadRequestException('page debe ser un entero positivo');
    if (limit < 1 || limit > 100) throw new BadRequestException('limit debe ser un entero positivo entre 1 y 100');

    let categoriaIdNum: number | undefined;
    if (categoriaId !== undefined && categoriaId !== '') {
      if (!/^\d+$/.test(String(categoriaId))) {
        throw new BadRequestException('categoriaId debe ser un entero positivo');
      }
      categoriaIdNum = Number(categoriaId);
      if (!Number.isInteger(categoriaIdNum) || categoriaIdNum < 1) {
        throw new BadRequestException('categoriaId debe ser un entero positivo');
      }
    }

    const normalizedSearch = typeof search === 'string' && search.trim() ? search.trim() : undefined;
    const includeCosts = await this.canViewProductCosts(req);
    const canSeeInactive = includeCosts && (includeInactive === 'true' || includeInactive === '1');
    return this.service.findAllProducts(page, limit, normalizedSearch, categoriaIdNum, includeCosts, canSeeInactive);
  }

  @Get('categoria/:categoriaId')
  @UseGuards(OptionalJwtAuthGuard)
  async findByCategory(
    @Req() req: Request & { user?: { sub?: number; type?: string } },
    @Param('categoriaId', ParseIntPipe) categoriaId: number,
  ) {
    const includeCosts = await this.canViewProductCosts(req);
    return this.service.findByCategory(categoriaId, includeCosts);
  }

  @Get('sucursal-principal')
  async getPublicCatalogBranch() {
    return this.service.getPublicCatalogBranch();
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  async findOne(@Req() req: Request & { user?: { sub?: number; type?: string } }, @Param('id', ParseIntPipe) id: number) {
    const includeCosts = await this.canViewProductCosts(req);
    return this.service.findOneProduct(id, includeCosts);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(@Body() dto: CreateProductDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.createProduct(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateProductDto, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.updateProduct(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
    if (!(await this.usersService.hasRole(req.user.sub, 'ADMINISTRADOR'))) throw new ForbiddenException('Se requiere rol ADMINISTRADOR');
    return this.service.removeProduct(id);
  }
}
