import type { ReactNode } from "react";

export interface AdminColumn<T> {
  label: string;
  render: (row: T) => ReactNode;
}
