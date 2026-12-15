// Los valores se inyectan en el bundle desde next.config.ts (opción `env`).
export const CONFIG = {
  googleClientId: process.env.GOOGLE_CLIENT_ID!,
  appsScriptUrl: process.env.APPS_SCRIPT_URL!,
  ordenesCsvUrl: process.env.ORDENES_CSV_URL!,
  espesoresCsvUrl: process.env.ESPESORES_CSV_URL!,
  idsCsvUrl: process.env.IDS_CSV_URL!,
  patCsvUrl: process.env.PAT_CSV_URL!,
  usuariosCsvUrl: process.env.USUARIOS_CSV_URL!,
}
