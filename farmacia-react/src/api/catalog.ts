import { apiRequest } from "./client";
import type { Categoria, Producto, Proveedor } from "../types/types";

export interface CategoryPayload {
  nombre: string;
  descripcion?: string | null;
  activo?: boolean;
}

export interface ProductPayload {
  categoria_id: number;
  codigo: string;
  nombre: string;
  descripcion?: string | null;
  presentacion?: string | null;
  concentracion?: string | null;
  unidad_medida?: string | null;
  laboratorio?: string | null;
  registro_sanitario?: string | null;
  stock_minimo?: number;
  precio_venta: string;
  requiere_receta?: boolean;
  es_esencial?: boolean;
  imagen_url?: string | null;
  activo?: boolean;
}

interface BackendCategory {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
}

interface BackendProduct {
  id: number;
  categoria_id: number;
  proveedor_principal_id: number | null;
  codigo: string;
  nombre: string;
  principio_activo: string | null;
  codigo_barras: string | null;
  laboratorio: string | null;
  forma_farmaceutica: string | null;
  registro_sanitario: string | null;
  stock_minimo: number;
  stock_disponible?: number | string | null;
  temperatura_almacenamiento: string | null;
  descripcion: string | null;
  presentacion: string | null;
  concentracion: string | null;
  unidad_medida: string | null;
  precio_venta: string | number;
  ultimo_costo?: string | number | null;
  costo_promedio?: string | number | null;
  requiere_receta: boolean;
  es_esencial: boolean;
  imagen_url: string | null;
  activo: boolean;
}

interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

function mapCategory(category: BackendCategory): Categoria {
  return {
    id: Number(category.id),
    nombre: category.nombre,
    descripcion: category.descripcion ?? null,
    activo: Boolean(category.activo),
  };
}

function mapRequiresPrescription(value: boolean): Producto["requiereReceta"] {
  return value ? "Sí" : "No";
}

export function mapProduct(
  product: BackendProduct,
  categoryNameById: Map<number, string>,
): Producto {
  const categoriaId = Number(product.categoria_id);
  return {
    id: Number(product.id),
    codigo: product.codigo,
    categoriaId,
    nombre: product.nombre,
    categoria: categoryNameById.get(categoriaId) ?? "Sin categoría",
    marca: product.laboratorio ?? null,
    proveedorPrincipalId:
      product.proveedor_principal_id == null
        ? null
        : Number(product.proveedor_principal_id),
    laboratorio: product.laboratorio ?? null,
    registroSanitario: product.registro_sanitario ?? null,
    stockMinimo: Number(product.stock_minimo ?? 0),
    // Stock real disponible para el catálogo (sucursal principal configurada / primera sucursal activa) desde vista_stock_disponible.
    // Si la API no lo envía o falla el mapeo, se usa 0 para no mostrar disponibilidad ficticia.
    stockActual: Math.max(0, Number(product.stock_disponible ?? 0)),
    descripcion: product.descripcion ?? null,
    presentacion: product.presentacion ?? null,
    concentracion: product.concentracion ?? null,
    unidadMedida: product.unidad_medida ?? null,
    precioVenta: Number(product.precio_venta ?? 0),
    requiereReceta: mapRequiresPrescription(Boolean(product.requiere_receta)),
    esEsencial: Boolean(product.es_esencial),
    activo: Boolean(product.activo),
    imagenUrl: product.imagen_url ?? null,
  };
}

export async function fetchCategories(): Promise<Categoria[]> {
  const response = await apiRequest<PaginatedResponse<BackendCategory>>(
    "/categorias?page=1&limit=100",
  );
  return (response.data ?? []).map(mapCategory);
}

export async function fetchProducts(params?: {
  search?: string;
  categoriaId?: number;
  includeInactive?: boolean;
}): Promise<Producto[]> {
  const [categories, productsResponse] = await Promise.all([
    fetchCategories(),
    apiRequest<PaginatedResponse<BackendProduct>>(
      `/productos?page=1&limit=100${params?.search ? `&search=${encodeURIComponent(params.search)}` : ""}${params?.categoriaId ? `&categoriaId=${params.categoriaId}` : ""}${params?.includeInactive ? "&includeInactive=true" : ""}`,
      { auth: Boolean(params?.includeInactive) },
    ),
  ]);
  const categoryNameById = new Map(categories.map((c) => [c.id, c.nombre]));
  return (productsResponse.data ?? []).map((product) =>
    mapProduct(product, categoryNameById),
  );
}

export async function fetchProductById(id: number): Promise<Producto | null> {
  const [categories, product] = await Promise.all([
    fetchCategories(),
    apiRequest<BackendProduct>(`/productos/${id}`),
  ]);
  const categoryNameById = new Map(categories.map((c) => [c.id, c.nombre]));
  return mapProduct(product, categoryNameById);
}

export async function fetchCatalogData(): Promise<{
  categories: Categoria[];
  products: Producto[];
}> {
  const [categoriesResponse, productsResponse] = await Promise.all([
    apiRequest<PaginatedResponse<BackendCategory>>("/categorias?page=1&limit=100"),
    apiRequest<PaginatedResponse<BackendProduct>>("/productos?page=1&limit=100"),
  ]);
  const categories = (categoriesResponse.data ?? []).map(mapCategory);
  const categoryNameById = new Map(categories.map((c) => [c.id, c.nombre]));
  const products = (productsResponse.data ?? []).map((product) =>
    mapProduct(product, categoryNameById),
  );
  return { categories, products };
}

export interface PublicBranch {
  id: number;
  nombre: string | null;
  direccion: string | null;
  ciudad: string | null;
  activo: boolean;
}

export async function fetchPublicPrincipalBranch(): Promise<PublicBranch | null> {
  return apiRequest<PublicBranch | null>("/productos/sucursal-principal");
}

export async function createCategory(payload: CategoryPayload): Promise<Categoria> {
  const created = await apiRequest<BackendCategory>("/categorias", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
  return mapCategory(created);
}

export async function updateCategory(id: number, payload: CategoryPayload): Promise<Categoria> {
  const updated = await apiRequest<BackendCategory>(`/categorias/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
  return mapCategory(updated);
}

export async function deleteCategory(id: number): Promise<void> {
  await apiRequest(`/categorias/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export async function createProduct(payload: ProductPayload): Promise<void> {
  await apiRequest<BackendProduct>("/productos", {
    method: "POST",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function updateProduct(id: number, payload: ProductPayload): Promise<void> {
  await apiRequest<BackendProduct>(`/productos/${id}`, {
    method: "PATCH",
    auth: true,
    body: JSON.stringify(payload),
  });
}

export async function deleteProduct(id: number): Promise<void> {
  await apiRequest(`/productos/${id}`, {
    method: "DELETE",
    auth: true,
  });
}

export function productToPayload(
  product: Pick<
    Producto,
    | "categoriaId"
    | "codigo"
    | "nombre"
    | "descripcion"
    | "presentacion"
    | "concentracion"
    | "unidadMedida"
    | "laboratorio"
    | "registroSanitario"
    | "stockMinimo"
    | "precioVenta"
    | "requiereReceta"
    | "esEsencial"
    | "imagenUrl"
    | "activo"
  >,
): ProductPayload {
  return {
    categoria_id: product.categoriaId,
    codigo: product.codigo.trim(),
    nombre: product.nombre.trim(),
    descripcion: product.descripcion?.trim() || null,
    presentacion: product.presentacion?.trim() || null,
    concentracion: product.concentracion?.trim() || null,
    unidad_medida: product.unidadMedida?.trim() || null,
    laboratorio: product.laboratorio?.trim() || null,
    registro_sanitario: product.registroSanitario?.trim() || null,
    stock_minimo: Math.max(0, Math.trunc(product.stockMinimo || 0)),
    precio_venta: Number(product.precioVenta).toFixed(2),
    requiere_receta: product.requiereReceta === "Sí",
    es_esencial: Boolean(product.esEsencial),
    imagen_url: product.imagenUrl?.trim() || null,
    activo: Boolean(product.activo),
  };
}

interface BackendSupplier {
  id: number;
  nombre: string;
  nit_ci: string | null;
  contacto: string | null;
  telefono: string | null;
  correo_electronico: string | null;
  direccion: string | null;
  activo: boolean;
}

export interface SupplierPayload {
  nombre: string;
  nit_ci?: string | null;
  contacto?: string | null;
  telefono?: string | null;
  correo_electronico?: string | null;
  direccion?: string | null;
  activo?: boolean;
}

function mapSupplier(s: BackendSupplier): Proveedor {
  return {
    id: Number(s.id),
    nombre: s.nombre,
    nit_ci: s.nit_ci ?? null,
    contacto: s.contacto ?? null,
    telefono: s.telefono ?? null,
    correo_electronico: s.correo_electronico ?? null,
    direccion: s.direccion ?? null,
    activo: Boolean(s.activo),
  };
}

export async function fetchSuppliers(includeInactive = false): Promise<Proveedor[]> {
  const res = await apiRequest<PaginatedResponse<BackendSupplier>>(
    `/proveedores?page=1&limit=100${includeInactive ? "&includeInactive=true" : ""}`,
    { auth: includeInactive },
  );
  return (res.data ?? []).map(mapSupplier);
}

export async function createSupplier(payload: SupplierPayload): Promise<void> {
  await apiRequest("/proveedores", { method: "POST", auth: true, body: JSON.stringify(payload) });
}

export async function updateSupplier(id: number, payload: SupplierPayload): Promise<void> {
  await apiRequest(`/proveedores/${id}`, { method: "PATCH", auth: true, body: JSON.stringify(payload) });
}

export async function deleteSupplier(id: number): Promise<void> {
  await apiRequest(`/proveedores/${id}`, { method: "DELETE", auth: true });
}


