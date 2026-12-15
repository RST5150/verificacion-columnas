import type { NextConfig } from "next";

// Variables que van al bundle del navegador. Se leen sin el prefijo
// NEXT_PUBLIC_ (Vercel no deja guardarlas con ese prefijo si están marcadas
// como sensibles); el prefijo NEXT_PUBLIC_ sigue valiendo como alternativa.
const VARS = [
  "GOOGLE_CLIENT_ID",
  "APPS_SCRIPT_URL",
  "ORDENES_CSV_URL",
  "ESPESORES_CSV_URL",
  "IDS_CSV_URL",
  "PAT_CSV_URL",
  "USUARIOS_CSV_URL",
];

const env: Record<string, string> = {};
for (const name of VARS) {
  env[name] = process.env[name] ?? process.env[`NEXT_PUBLIC_${name}`] ?? "";
}

const nextConfig: NextConfig = {
  env,
};

export default nextConfig;
