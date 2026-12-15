# Farmacia Magistral

Monorepositorio del proyecto **Farmacia Magistral**.

## Estructura

- `farmacia-react/` — Frontend (React + Vite + TypeScript)
- `farmacia-backend/` — Backend (NestJS + TypeORM + PostgreSQL)

## Requisitos

- Node.js (recomendado 18+)
- npm
- PostgreSQL (local o Neon)

## Configuración

Cada proyecto incluye un archivo `.env.example` como referencia. Copia el ejemplo a `.env` dentro de cada proyecto y completa los valores necesarios.

### Backend (`farmacia-backend`)

```bash
cd farmacia-backend
npm install
cp .env.example .env
# Edita .env con tus credenciales locales
npm run start:dev
```

### Frontend (`farmacia-react`)

```bash
cd farmacia-react
npm install
cp .env.example .env
# Edita .env con la URL del backend
npm run dev
```

## Scripts útiles

### Backend
- `npm run start:dev` — servidor en modo desarrollo
- `npm run build` — compilar
- `npm run test` — pruebas

### Frontend
- `npm run dev` — servidor de desarrollo
- `npm run build` — compilación de producción
- `npm run preview` — vista previa de build

## Base de datos

Los scripts SQL de esquema/migraciones se encuentran en `farmacia-backend/database/`.
No se incluyen dumps con datos ni credenciales reales.
