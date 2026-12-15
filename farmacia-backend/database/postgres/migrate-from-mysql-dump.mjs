#!/usr/bin/env node
/**
 * Migra datos desde el dump MySQL (XAMPP) a PostgreSQL (Neon).
 *
 * NO toca XAMPP. NO modifica el dump. NO se ejecuta automáticamente.
 *
 * Uso:
 *   node database/postgres/migrate-from-mysql-dump.mjs --dry-run
 *   node database/postgres/migrate-from-mysql-dump.mjs --execute
 *
 * Requisitos para --execute:
 *   - DB_TYPE=postgres
 *   - DATABASE_URL=postgresql://... (Neon)  o variables DB_HOST/DB_PORT/DB_USERNAME/DB_PASSWORD/DB_DATABASE
 *   - DB_SSL=true (recomendado Neon)
 *
 * Seguridad:
 *   - Por defecto hace DRY RUN (no conecta a DB, solo analiza dump y genera reporte).
 *   - Para ejecutar real: pasar --execute y --confirm-target=<host-o-url-sin-password>.
 *   - No elimina datos existentes automáticamente; falla si ya hay filas (salvo --allow-non-empty).
 */

import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import pg from 'pg';

const { Client } = pg;

const args = new Set(process.argv.slice(2));
const getArg = (name) => {
  const p = `--${name}=`;
  const hit = process.argv.find((a) => a.startsWith(p));
  return hit ? hit.slice(p.length) : undefined;
};

const EXECUTE = args.has('--execute');
const DRY_RUN = !EXECUTE || args.has('--dry-run');
const ALLOW_NON_EMPTY = args.has('--allow-non-empty');
const DUMP_PATH = path.resolve(getArg('dump') || 'database/farmacia_magistral_test.sql');
const SCHEMA_PATH = path.resolve(getArg('schema') || 'database/postgres/001_schema.sql');
const VIEWS_PATH = path.resolve(getArg('views') || 'database/postgres/002_views.sql');
const REPORT_PATH = path.resolve(getArg('report') || 'database/postgres/migration-validation-report.json');
const CONFIRM_TARGET = getArg('confirm-target') || '';

function die(msg) {
  console.error(`\n[ERROR] ${msg}\n`);
  process.exit(1);
}

function maskUrl(url) {
  if (!url) return '';
  try {
    const u = new URL(url);
    if (u.password) u.password = '***';
    return u.toString();
  } catch {
    return url.replace(/:(\/\/[^:/?#]+:)[^@]+@/, ':$1***@');
  }
}

function readText(file) {
  return fs.readFileSync(file, 'utf8');
}

function parseDump(sql) {
  const lines = sql.split(/\r?\n/);
  const viewNames = new Set([
    'vista_alertas_stock_minimo','vista_clientes_frecuentes','vista_pagos_pendientes','vista_pagos_por_metodo',
    'vista_pedidos_pendientes','vista_productos_mas_vendidos','vista_productos_por_vencer','vista_stock_disponible',
    'vista_ventas_diarias','vista_ventas_mensuales','vista_ventas_por_sucursal',
  ]);

  const tables = [];
  const tableMap = new Map();
  const views = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const m = line.match(/^CREATE TABLE `([^`]+)` \(/);
    if (m) {
      const name = m[1];
      const columns = [];
      const block = [line];
      for (let j = i + 1; j < lines.length; j++) {
        const t = lines[j];
        block.push(t);
        const trimmed = t.trim();
        const cm = trimmed.match(/^`([^`]+)`\s+(.*?)(,?)$/);
        if (cm) columns.push({ name: cm[1], mysqlDef: cm[2].replace(/,$/, '').trim() });
        if (trimmed.startsWith(') ENGINE=') || trimmed === ');' || trimmed === ') ;') { i = j; break; }
      }
      const entry = { name, columns, isViewStub: viewNames.has(name), insertCount: 0, rows: [] };
      tables.push(entry);
      tableMap.set(name, entry);
      continue;
    }

    const ins = line.match(/^INSERT INTO `([^`]+)`\s*(\(([^)]*)\))?\s*VALUES\s*(.*)$/i);
    if (ins) {
      const name = ins[1];
      let chunk = line;
      let j = i;
      while (!chunk.trimEnd().endsWith(';') && j + 1 < lines.length) { j++; chunk += '\n' + lines[j]; }
      i = j;
      const entry = tableMap.get(name);
      if (!entry) continue;
      const colsMatch = chunk.match(/^INSERT INTO `[^`]+`\s*\(([^)]*)\)\s*VALUES\s*/is);
      const colNames = colsMatch ? colsMatch[1].split(',').map((s) => s.trim().replace(/`/g, '')) : entry.columns.map((c) => c.name);
      const valuesPart = chunk.replace(/^INSERT INTO `[^`]+`\s*(?:\([^)]*\))?\s*VALUES\s*/is, '').trim().replace(/;\s*$/, '');
      const tuples = splitTuples(valuesPart);
      for (const tuple of tuples) {
        const values = parseTuple(tuple);
        const row = {};
        colNames.forEach((c, idx) => { row[c] = values[idx]; });
        entry.rows.push(row);
      }
      entry.insertCount += tuples.length;
      continue;
    }

    if (line.startsWith('CREATE ALGORITHM=') && line.includes(' VIEW ')) {
      const vm = line.match(/VIEW `([^`]+)`/);
      views.push({ name: vm ? vm[1] : '?', sql: line });
    }
  }

  const realTables = tables.filter((t) => !t.isViewStub);
  return { tables: realTables, views, viewStubs: tables.filter((t) => t.isViewStub) };
}

function splitTuples(valuesPart) {
  const tuples = [];
  let depth = 0;
  let inString = false;
  let escape = false;
  let start = -1;
  for (let i = 0; i < valuesPart.length; i++) {
    const ch = valuesPart[i];
    if (inString) {
      if (escape) { escape = false; continue; }
      if (ch === '\\') { escape = true; continue; }
      if (ch === "'") inString = false;
      continue;
    }
    if (ch === "'") { inString = true; continue; }
    if (ch === '(') { if (depth === 0) start = i + 1; depth++; continue; }
    if (ch === ')') {
      depth--;
      if (depth === 0 && start >= 0) {
        tuples.push(valuesPart.slice(start, i));
        start = -1;
      }
      continue;
    }
  }
  return tuples;
}

function parseTuple(tuple) {
  const out = [];
  let cur = '';
  let inString = false;
  let escape = false;
  for (let i = 0; i < tuple.length; i++) {
    const ch = tuple[i];
    if (inString) {
      if (escape) {
        // MySQL escapes: \0 \' \" \n \r \Z \\ 
        if (ch === 'n') cur += '\n';
        else if (ch === 'r') cur += '\r';
        else if (ch === 't') cur += '\t';
        else if (ch === '0') cur += '\0';
        else if (ch === 'Z') cur += '\x1a';
        else cur += ch; // includes ' " \
        escape = false;
        continue;
      }
      if (ch === '\\') { escape = true; continue; }
      if (ch === "'") { inString = false; continue; }
      cur += ch;
      continue;
    }
    if (ch === "'") { inString = true; continue; }
    if (ch === ',') { out.push(normalizeScalar(cur.trim())); cur = ''; continue; }
    cur += ch;
  }
  out.push(normalizeScalar(cur.trim()));
  return out;
}

function normalizeScalar(token) {
  if (token === 'NULL') return null;
  // numbers (int/decimal). Keep as string? better number where safe
  if (/^-?\d+(\.\d+)?$/.test(token)) return token; // keep as string to preserve precision
  return token;
}

function coerceValue(value, mysqlDef) {
  if (value === null) return null;
  const def = (mysqlDef || '').toLowerCase();
  if (def.startsWith('tinyint(1)')) {
    if (value === '0') return false;
    if (value === '1') return true;
    return Boolean(Number(value));
  }
  if (/\bjson\b/.test(def)) {
    if (typeof value === 'string') {
      try { return JSON.parse(value); } catch { return value; }
    }
    return value;
  }
  // int/bigint/decimal keep as string to avoid precision loss; pg driver accepts strings
  return value;
}

function quoteIdent(name) {
  return '"' + String(name).replace(/"/g, '""') + '"';
}

async function getPgClient() {
  const databaseUrl = process.env.DATABASE_URL;
  const ssl = String(process.env.DB_SSL || '').toLowerCase() === 'true' || Boolean(databaseUrl);
  const rejectUnauthorized = String(process.env.DB_SSL_REJECT_UNAUTHORIZED || 'true').toLowerCase() !== 'false';
  const base = {
    ssl: ssl ? { rejectUnauthorized } : undefined,
  };
  if (databaseUrl) return new Client({ connectionString: databaseUrl, ...base });
  return new Client({
    host: process.env.DB_HOST || 'localhost',
    port: Number(process.env.DB_PORT || 5432),
    user: process.env.DB_USERNAME || 'postgres',
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE || 'postgres',
    ...base,
  });
}

function targetDescriptor() {
  if (process.env.DATABASE_URL) return maskUrl(process.env.DATABASE_URL);
  return `${process.env.DB_HOST || 'localhost'}:${process.env.DB_PORT || 5432}/${process.env.DB_DATABASE || 'postgres'}`;
}

async function main() {
  if (!fs.existsSync(DUMP_PATH)) die(`No existe dump: ${DUMP_PATH}`);
  const dumpSql = readText(DUMP_PATH);
  const parsed = parseDump(dumpSql);

  const report = {
    generatedAt: new Date().toISOString(),
    dumpPath: path.relative(process.cwd(), DUMP_PATH),
    schemaPath: path.relative(process.cwd(), SCHEMA_PATH),
    viewsPath: path.relative(process.cwd(), VIEWS_PATH),
    dryRun: DRY_RUN,
    source: {
      tableCount: parsed.tables.length,
      viewCount: parsed.views.length,
      tables: parsed.tables.map((t) => ({ name: t.name, rows: t.rows.length, columns: t.columns.map((c) => c.name) })),
      views: parsed.views.map((v) => v.name),
    },
    target: null,
    actions: [],
    warnings: [],
  };

  // basic validations
  const expectedTables = 46;
  const expectedViews = 11;
  if (parsed.tables.length !== expectedTables) report.warnings.push(`Se esperaban ${expectedTables} tablas reales y se encontraron ${parsed.tables.length}.`);
  if (parsed.views.length !== expectedViews) report.warnings.push(`Se esperaban ${expectedViews} vistas y se encontraron ${parsed.views.length}.`);
  if (!parsed.tables.find((t) => t.name === 'pagos_compra')) report.warnings.push('No se encontró tabla pagos_compra en el dump.');

  // dump-level identity/sequence plan
  const sequencePlan = [];
  for (const t of parsed.tables) {
    const hasId = t.columns.some((c) => c.name === 'id');
    if (!hasId) continue;
    const ids = t.rows.map((r) => r.id).filter((v) => v !== null && v !== undefined).map((v) => Number(v)).filter((n) => Number.isFinite(n));
    const maxId = ids.length ? Math.max(...ids) : null;
    sequencePlan.push({ table: t.name, column: 'id', maxId, rows: t.rows.length });
  }
  report.sequencePlan = sequencePlan;

  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));

  console.log(`Dump analizado: ${parsed.tables.length} tablas, ${parsed.views.length} vistas.`);
  console.log(`Reporte: ${path.relative(process.cwd(), REPORT_PATH)}`);
  for (const t of parsed.tables) console.log(` - ${t.name}: ${t.rows.length} filas`);
  console.log(`Vistas: ${parsed.views.map((v) => v.name).join(', ')}`);

  if (DRY_RUN) {
    console.log('\nDRY RUN: no se conectó a PostgreSQL ni se importaron datos.');
    console.log('Para ejecutar: --execute --confirm-target=<host/db o url enmascarada> (y variables de conexión a Neon).');
    return;
  }

  if (String(process.env.DB_TYPE || '').toLowerCase() !== 'postgres') {
    die('DB_TYPE debe ser postgres para ejecutar la importación.');
  }
  const target = targetDescriptor();
  if (!CONFIRM_TARGET) {
    die(`Falta --confirm-target. Objetivo detectado: ${target}`);
  }
  if (!target.includes(CONFIRM_TARGET) && !maskUrl(process.env.DATABASE_URL || '').includes(CONFIRM_TARGET)) {
    die(`--confirm-target no coincide con el objetivo detectado (${target}).`);
  }

  const client = await getPgClient();
  await client.connect();
  try {
    report.target = { descriptor: target, confirmedWith: CONFIRM_TARGET };

    // 1) Aplicar esquema (idempotente, trae su propia transacci?n BEGIN/COMMIT)
    const schemaSql = readText(SCHEMA_PATH);
    await client.query(schemaSql);

    // 2) Verificar que tablas existen y est?n vac?as (salvo override)
    for (const t of parsed.tables) {
      const r = await client.query(`SELECT COUNT(*)::int AS c FROM ${quoteIdent(t.name)}`);
      const count = r.rows[0]?.c ?? 0;
      if (count > 0 && !ALLOW_NON_EMPTY) {
        throw new Error(`La tabla ${t.name} ya tiene ${count} filas. Usa --allow-non-empty solo si sabes lo que haces.`);
      }
    }

    // 3) Importar datos en una transacci?n
    await client.query('BEGIN');
    await client.query("SET LOCAL session_replication_role = 'replica'");

    const inserted = [];
    for (const t of parsed.tables) {
      const cols = t.columns.map((c) => c.name);
      if (t.rows.length === 0) { inserted.push({ table: t.name, rows: 0 }); continue; }
      const colIdents = cols.map(quoteIdent).join(', ');
      const hasId = cols.includes('id');
      for (const row of t.rows) {
        const values = cols.map((c) => {
          const def = t.columns.find((x) => x.name === c)?.mysqlDef || '';
          return coerceValue(row[c], def);
        });
        const placeholders = values.map((_, idx) => `$${idx + 1}`).join(', ');
        const sql = `INSERT INTO ${quoteIdent(t.name)} (${colIdents}) ${hasId ? 'OVERRIDING SYSTEM VALUE ' : ''}VALUES (${placeholders})`;
        await client.query(sql, values);
      }
      inserted.push({ table: t.name, rows: t.rows.length });
      console.log(`Insertado ${t.name}: ${t.rows.length}`);
    }

    // Reset sequences/identities
    const sequenceResets = [];
    for (const t of parsed.tables) {
      const hasId = t.columns.some((c) => c.name === 'id');
      if (!hasId) continue;
      const q = `
        SELECT setval(
          pg_get_serial_sequence($1, 'id'),
          COALESCE((SELECT MAX("id") FROM ${quoteIdent(t.name)}), 1),
          COALESCE((SELECT MAX("id") IS NOT NULL FROM ${quoteIdent(t.name)}), false)
        ) AS value`;
      const r = await client.query(q, [t.name]);
      sequenceResets.push({ table: t.name, sequenceValue: r.rows[0]?.value ?? null });
    }

    await client.query('COMMIT');

    // 4) Aplicar vistas (trae su propia transacci?n)
    const viewsSql = readText(VIEWS_PATH);
    await client.query(viewsSql);

    // 5) Validaci?n counts
    const targetCounts = [];
    for (const t of parsed.tables) {
      const r = await client.query(`SELECT COUNT(*)::int AS c FROM ${quoteIdent(t.name)}`);
      targetCounts.push({ table: t.name, sourceRows: t.rows.length, targetRows: r.rows[0]?.c ?? 0, ok: (r.rows[0]?.c ?? 0) === t.rows.length });
    }
    const viewChecks = [];
    for (const v of parsed.views) {
      try {
        await client.query(`SELECT 1 FROM ${quoteIdent(v.name)} LIMIT 1`);
        viewChecks.push({ view: v.name, ok: true });
      } catch (e) {
        viewChecks.push({ view: v.name, ok: false, error: String(e.message || e) });
      }
    }

    report.inserted = inserted;
    report.sequenceResets = sequenceResets;
    report.targetCounts = targetCounts;
    report.viewChecks = viewChecks;
    report.success = targetCounts.every((x) => x.ok) && viewChecks.every((x) => x.ok);
    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
    console.log(`\nMigración completada. Reporte: ${REPORT_PATH}`);
    if (!report.success) process.exit(2);
  } catch (err) {
    try { await client.query('ROLLBACK'); } catch {}
    report.error = String(err?.message || err);
    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2));
    die(report.error);
  } finally {
    await client.end().catch(() => {});
  }
}

main().catch((e) => die(String(e?.stack || e)));
