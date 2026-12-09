# Verificación de columnas

App interna para registrar inspecciones de columnas de alumbrado público: órdenes de servicio, columnas inspeccionadas y un dashboard con estadísticas.

Stack: Next.js 16 (App Router), React 19, TypeScript y Tailwind 4. No hay base de datos ni servidor propio: **Google Sheets es el backend**.

## Arquitectura

- **Lectura:** el cliente descarga las hojas `OrdenesServicio`, `ColumnasInspeccionadas` y `Usuarios` publicadas como CSV (`src/lib/sheets/read.ts`).
- **Escritura:** POST a un Web App de Google Apps Script (`scripts/apps-script/Code.gs`), que verifica el ID token de Google y el rol del usuario en la hoja `Usuarios`.
- **Auth:** Google Sign-In. Solo acceden los emails listados en la hoja `Usuarios` (roles `user` y `admin`).

## Configuración

1. Copiá `.env.local.example` a `.env.local` y completá:

   | Variable | Descripción |
   | --- | --- |
   | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Client ID de Google OAuth (el mismo que `CLIENT_ID` en `Code.gs`) |
   | `NEXT_PUBLIC_APPS_SCRIPT_URL` | URL del Web App de Apps Script desplegado |
   | `NEXT_PUBLIC_ORDENES_CSV_URL` | URL CSV publicada de la hoja `OrdenesServicio` |
   | `NEXT_PUBLIC_COLUMNAS_CSV_URL` | URL CSV publicada de la hoja `ColumnasInspeccionadas` |
   | `NEXT_PUBLIC_USUARIOS_CSV_URL` | URL CSV publicada de la hoja `Usuarios` |

2. Pegá `scripts/apps-script/Code.gs` en un proyecto de Apps Script vinculado a la planilla y desplegalo como Web App (acceso "Cualquier usuario").

## Desarrollo

```bash
pnpm install
pnpm dev
```

Abrí [http://localhost:3000](http://localhost:3000). Otros comandos: `pnpm build`, `pnpm start`, `pnpm lint`.
