# Mitigación del Riesgo Eléctrico

App interna del Programa de Mitigación del Riesgo Eléctrico (Secc. 4 Art. 3 Inc. 6 del Pliego de Bases y Condiciones). Se carga una orden de servicio (N° y empresa) con los registros de tres anexos: espesor de columnas (Anexo 1), comprobación de ID (Anexo 2) y medición de P.A.T. (Anexo 3).

El sistema anterior (verificación mecánica de columnas, con dashboard) quedó en la rama `legacy/verificacion-columnas`.

Stack: Next.js 16 (App Router), React 19, TypeScript y Tailwind 4. No hay base de datos ni servidor propio: **Google Sheets es el backend**.

## Arquitectura

- **Lectura:** el cliente descarga las hojas `Ordenes`, `EspesorColumnas`, `ComprobacionID`, `MedicionesPAT` y `Usuarios` publicadas como CSV (`src/lib/sheets/read.ts`).
- **Escritura:** POST a un Web App de Google Apps Script (`scripts/apps-script/Code.gs`), que verifica el ID token de Google y el rol del usuario en la hoja `Usuarios`.
- **Auth:** Google Sign-In. Solo acceden los emails listados en la hoja `Usuarios` (roles `user` y `admin`).

## Configuración

1. Copiá `.env.local.example` a `.env.local` y completá:

   | Variable | Descripción |
   | --- | --- |
   | `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | Client ID de Google OAuth (el mismo que `CLIENT_ID` en `Code.gs`) |
   | `NEXT_PUBLIC_APPS_SCRIPT_URL` | URL del Web App de Apps Script desplegado |
   | `NEXT_PUBLIC_ORDENES_CSV_URL` | URL CSV publicada de la hoja `Ordenes` |
   | `NEXT_PUBLIC_ESPESORES_CSV_URL` | URL CSV publicada de la hoja `EspesorColumnas` |
   | `NEXT_PUBLIC_IDS_CSV_URL` | URL CSV publicada de la hoja `ComprobacionID` |
   | `NEXT_PUBLIC_PAT_CSV_URL` | URL CSV publicada de la hoja `MedicionesPAT` |
   | `NEXT_PUBLIC_USUARIOS_CSV_URL` | URL CSV publicada de la hoja `Usuarios` |

2. Creá las hojas con los encabezados (fila 1) definidos en `ANEXOS` y `ORDENES_FIELDS` de `Code.gs`.

3. Pegá `scripts/apps-script/Code.gs` en un proyecto de Apps Script vinculado a la planilla y desplegalo como Web App (acceso "Cualquier usuario").

4. Fotos de tableros (Anexo 2): creá una carpeta en Drive, pegá su ID en `FOTOS_FOLDER_ID` de `Code.gs` y volvé a desplegar (Google pide autorizar el acceso a Drive). Las fotos heredan los permisos de esa carpeta: quien deba verlas desde la app necesita acceso a ella. Si `FOTOS_FOLDER_ID` está vacío, guardar una orden con foto da error.

## Desarrollo

```bash
pnpm install
pnpm dev
```

Abrí [http://localhost:3000](http://localhost:3000). Otros comandos: `pnpm build`, `pnpm start`, `pnpm lint`.
