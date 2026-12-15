export interface Categoria {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
}

export interface Proveedor {
  id: number;
  nombre: string;
  nit_ci: string | null;
  contacto: string | null;
  telefono: string | null;
  correo_electronico: string | null;
  direccion: string | null;
  activo: boolean;
}

export type EstadoReceta = "No" | "Sí" | "Según presentación" | "Verificar";

export interface Producto {
  id: number;
  codigo: string;
  categoriaId: number;
  nombre: string;
  categoria: string;
  marca: string | null;
  proveedorPrincipalId: number | null;
  laboratorio: string | null;
  registroSanitario: string | null;
  stockMinimo: number;
  stockActual: number;
  descripcion: string | null;
  presentacion: string | null;
  concentracion: string | null;
  unidadMedida: string | null;
  precioVenta: number;
  requiereReceta: EstadoReceta;
  esEsencial: boolean;
  activo: boolean;
  imagenUrl: string | null;
}

export interface ItemCarrito {
  producto: Producto;
  cantidad: number;
}

