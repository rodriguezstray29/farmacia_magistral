import type { AdminColumn } from "../types/admin";

interface AdminTableProps<T> {
  rows: T[];
  columns: AdminColumn<T>[];
  emptyMessage?: string;
}

// Muestra los registros en una tabla reutilizable.
function AdminTable<T>({
  rows,
  columns,
  emptyMessage = "No hay registros para mostrar.",
}: AdminTableProps<T>) {
  if (rows.length === 0) {
    return <p className="table-empty">{emptyMessage}</p>;
  }

  return (
    <div className="table-scroll">
      <table className="admin-table">
        <thead>
          <tr>
            {columns.map((column) => (
              <th key={column.label} scope="col">
                {column.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={index}>
              {columns.map((column) => (
                <td key={column.label}>{column.render(row)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default AdminTable;
