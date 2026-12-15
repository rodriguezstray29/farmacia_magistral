# Migración Farmacia Magistral: MySQL/MariaDB (XAMPP) -> PostgreSQL (Neon)

Este directorio contiene scripts **preparados** para PostgreSQL. **No ejecutar automáticamente**.

## Objetivo
- Producción/online: PostgreSQL en Neon.
- Local: MySQL/MariaDB en XAMPP (intacto).
- Sin pérdida de funcionalidades, tablas, columnas ni datos.

## Archivos
- `001_schema.sql`: esquema PostgreSQL equivalente (45 tablas base + `pagos_compra` = 46).
- `002_views.sql`: 11 vistas con mismas columnas/salida lógica.
- (Este README): procedimiento manual.

## Reglas de seguridad
- No modificar ni borrar la base XAMPP.
- No sobrescribir `.env` local.
- No ejecutar scripts sobre Neon sin respaldo/confirmación.
- `synchronize` debe permanecer en `false`.

## 1) Preparar Neon
1. Crear proyecto/base en Neon.
2. Obtener `DATABASE_URL` (connection string) y confirmar SSL.
3. Configurar variables (en hosting o en `.env.neon` local, sin tocar `.env`):
   - `DB_TYPE=postgres`
   - `DATABASE_URL=postgresql://USER:PASSWORD@HOST/DB?sslmode=require`
   - `DB_SSL=true`
   - `DB_SSL_REJECT_UNAUTHORIZED=true`

## 2) Crear esquema en Neon (manual)
Ejecutar en una base Neon vacía (por psql/SQL editor de Neon):
1. `001_schema.sql`
2. Cargar datos (ver sección 3)
3. `002_views.sql`

> Nota: las tablas usan `BIGINT GENERATED ALWAYS AS IDENTITY`. Al importar datos con IDs explícitos, usar `OVERRIDING SYSTEM VALUE` o deshabilitar temporalmente la identidad y luego reajustar secuencias.

## 3) Migrar datos de XAMPP a Neon (sin tocar XAMPP)

**Fuente única (dump definitivo):** `database/farmacia_magistral_test.sql`

### Opción automatizada preparada (recomendada para este proyecto)
1. Dry-run (sin DB, genera/actualiza reporte):
`ash
node database/postgres/migrate-from-mysql-dump.mjs --dry-run
``r
2. Ejecución real en Neon (cuando tengas DATABASE_URL):
`ash
DB_TYPE=postgres DATABASE_URL="postgresql://USER:PASSWORD@HOST/DB?sslmode=require" DB_SSL=true node database/postgres/migrate-from-mysql-dump.mjs --execute --confirm-target=HOST/DB
``r
- El script aplica `001_schema.sql`, importa datos preservando IDs (`OVERRIDING SYSTEM VALUE`), reajusta secuencias (`setval`), aplica `002_views.sql` y genera reporte JSON con conteos origen/destino.
- No toca XAMPP ni el dump. Falla si el destino ya tiene datos (salvo `--allow-non-empty`).


### Opción recomendada: pgloader (si está disponible)
- Exporta/lee MySQL y carga a PostgreSQL.
- Requiere revisar mapeos (`tinyint(1)`->boolean, enums, fechas).
- No ejecutar contra XAMPP en modo destructivo; solo lectura.

Ejemplo orientativo (ajustar credenciales reales):
```sql
LOAD DATABASE
  FROM mysql://USER:PASSWORD@localhost:3306/farmacia_magistral
  INTO postgresql://USER:PASSWORD@HOST/DB?sslmode=require
WITH include drop, create tables, create indexes, reset sequences,
     workers = 1, concurrency = 1
SET maintenance_work_mem to '128MB', work_mem to '12MB'
CAST type tinyint to boolean using tinyint-to-boolean;
```
**Importante:** validar antes en entorno de prueba. Si usas pgloader para crear tablas, compara contra `001_schema.sql` y conserva nombres/campos.

### Opción manual controlada (portable)
1. Hacer backup MySQL (solo lectura):
   - `mysqldump --host=localhost --port=3306 -u root -p --single-transaction --routines=false --triggers=false farmacia_magistral > backup_xampp.sql`
2. Transformar datos a PostgreSQL (ETL/script) respetando:
   - booleanos (`0/1` -> `false/true`)
   - enums (texto igual)
   - fechas `0000-00-00` (si existieran) -> NULL
   - `AUTO_INCREMENT` -> secuencias/identity al máximo ID
3. Insertar en orden de dependencias (catálogos -> transacciones).
4. Recalcular secuencias:
```sql
-- Ejemplo (repetir por tabla con identity/serial)
SELECT setval(pg_get_serial_sequence('"usuarios"', 'id'), COALESCE((SELECT MAX(id) FROM "usuarios"), 1), true);
```

## 4) Verificación (obligatoria)
- Conteo por tabla: 46 tablas en PostgreSQL = MySQL.
- Vistas: 11 vistas creadas y consultables.
- Checks funcionales:
  - login usuario/cliente
  - catálogo y stock (`vista_stock_disponible`)
  - crear compra / pago compra / anular
  - apertura inventario
  - carrito + pedido
  - pago pedido/venta + estado
  - venta desde pedido
  - reportes (incluye ventas detalle con productos)
- Validar que endpoints no cambian (frontend intacto).

## 5) Cambiar entre motores

### Usar XAMPP local (default)
En `.env`:
```env
DB_TYPE=mysql
DB_HOST=localhost
DB_PORT=3306
DB_USERNAME=root
DB_PASSWORD=
DB_DATABASE=farmacia_magistral
DB_SSL=false
```

### Usar Neon
En `.env.neon` o variables del hosting:
```env
DB_TYPE=postgres
DATABASE_URL=postgresql://USER:PASSWORD@HOST/DB?sslmode=require
DB_SSL=true
```

## 6) Rollback a MySQL
1. Detener backend.
2. Restaurar variables a `DB_TYPE=mysql` (o usar `.env` local original).
3. Iniciar backend.
4. No se requiere revertir XAMPP porque la migración no lo modifica.

## 7) Notas de compatibilidad aplicadas en backend
- Config dual MySQL/PostgreSQL por `DB_TYPE`.
- `pg` agregado; `mysql2` se mantiene para local.
- Placeholders SQL adaptados (`?` MySQL / `$n` Postgres).
- Consultas MySQL específicas adaptadas (`CURDATE`, `DATE_ADD`, `GROUP_CONCAT`, `insertId/RETURNING`).
- `synchronize: false` mantenido.
