import type { DataSource, EntityManager } from 'typeorm';

export type DbDialect = 'postgres';

type Queryable = Pick<DataSource, 'query' | 'options'> | Pick<EntityManager, 'query'>;

export function getDbDialect(_source?: { options?: { type?: unknown } } | null): DbDialect {
  return 'postgres';
}

export function isPostgres(_source?: { options?: { type?: unknown } } | null): boolean {
  return true;
}

/**
 * Convierte placeholders '?' a '$1..$n' para PostgreSQL (pg).
 * No convierte dentro de strings SQL simples ('...').
 */
export function toDbParams(sql: string, _dialect: DbDialect = 'postgres'): string {
  let index = 0;
  let out = '';
  let inSingleQuote = false;
  let inDoubleQuote = false;
  let inBacktick = false;

  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    const next = sql[i + 1];

    if (inSingleQuote) {
      out += ch;
      if (ch === "'" && next === "'") {
        out += next;
        i++;
      } else if (ch === "'") {
        inSingleQuote = false;
      }
      continue;
    }
    if (inDoubleQuote) {
      out += ch;
      if (ch === '"' && next === '"') {
        out += next;
        i++;
      } else if (ch === '"') {
        inDoubleQuote = false;
      }
      continue;
    }
    if (inBacktick) {
      out += ch;
      if (ch === '`') inBacktick = false;
      continue;
    }

    if (ch === "'") {
      inSingleQuote = true;
      out += ch;
      continue;
    }
    if (ch === '"') {
      inDoubleQuote = true;
      out += ch;
      continue;
    }
    if (ch === '`') {
      inBacktick = true;
      out += ch;
      continue;
    }

    if (ch === '?') {
      index += 1;
      out += `$${index}`;
      continue;
    }

    out += ch;
  }

  return out;
}

export function dbQuery<T = any>(
  queryable: Queryable,
  _dialect: DbDialect,
  sql: string,
  params: unknown[] = [],
): Promise<T> {
  return (queryable as any).query(toDbParams(sql, 'postgres'), params) as Promise<T>;
}

export function inPlaceholders(_dialect: DbDialect, values: unknown[], startIndex = 1): string {
  if (values.length === 0) return '';
  return values.map((_, i) => `$${startIndex + i}`).join(',');
}

export function sqlCurrentDate(_dialect: DbDialect = 'postgres'): string {
  return 'CURRENT_DATE';
}

export function sqlDateAddDays(_dialect: DbDialect, dateExpr: string, days: number): string {
  return `(${dateExpr} + INTERVAL '${days} days')`;
}

export function sqlCastDate(_dialect: DbDialect, expr: string): string {
  return `CAST(${expr} AS date)`;
}

export function sqlStringAgg(_dialect: DbDialect, expr: string, separator = ', ', orderByExpr?: string): string {
  const order = orderByExpr ? ` ORDER BY ${orderByExpr}` : '';
  return `STRING_AGG(DISTINCT ${expr}, '${separator}'${order})`;
}
