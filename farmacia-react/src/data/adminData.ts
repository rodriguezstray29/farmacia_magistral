import type { AdminColumn } from "../types/admin";

export interface AdminRecord {
  id: string;
  nombre: string;
  detalle: string;
  estado: string;
  valor: string;
}

export interface AdminModuleConfig {
  titulo: string;
  descripcion: string;
  accion: string;
  referenciaSql: string;
  columnas: AdminColumn<AdminRecord>[];
  registros: AdminRecord[];
  soloLectura?: boolean;
}

export const adminBaseColumns: AdminColumn<AdminRecord>[] = [
  { label: "Código", render: (row) => row.id },
  { label: "Nombre", render: (row) => row.nombre },
  { label: "Detalle", render: (row) => row.detalle },
  { label: "Estado", render: (row) => row.estado },
  { label: "Valor", render: (row) => row.valor },
];
