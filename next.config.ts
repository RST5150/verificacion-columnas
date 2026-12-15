import type { NextConfig } from "next";

// Variables que van al bundle del navegador. Se leen con el prefijo
// NEXT_ en lugar de NEXT_PUBLIC_ (Vercel no deja guardarlas con ese prefijo si están marcadas
// como sensibles); el prefijo NEXT_PUBLIC_ sigue valiendo como alternativa.
const VARS = [
  "NEXT_GOOGLE_CLIENT_ID",
  "NEXT_APPS_SCRIPT_URL",
  "NEXT_ORDENES_CSV_URL",
  "NEXT_ESPESORES_CSV_URL",
  "NEXT_IDS_CSV_URL",
  "NEXT_PAT_CSV_URL",
  "NEXT_USUARIOS_CSV_URL",
];

const env: Record<string, string> = {};
for (const name of VARS) {
  env[name] = process.env[name] ?? process.env[name.replace("NEXT_", "NEXT_PUBLIC_")] ?? "";
}

const nextConfig: NextConfig = {
  env,
};

export default nextConfig;
