// Los valores se inyectan en el bundle desde next.config.ts (opción `env`).
export const CONFIG = {
  googleClientId: process.env.NEXT_GOOGLE_CLIENT_ID!,
  appsScriptUrl: process.env.NEXT_APPS_SCRIPT_URL!,
  ordenesCsvUrl: process.env.NEXT_ORDENES_CSV_URL!,
  espesoresCsvUrl: process.env.NEXT_ESPESORES_CSV_URL!,
  idsCsvUrl: process.env.NEXT_IDS_CSV_URL!,
  patCsvUrl: process.env.NEXT_PAT_CSV_URL!,
  usuariosCsvUrl: process.env.NEXT_USUARIOS_CSV_URL!,
}
