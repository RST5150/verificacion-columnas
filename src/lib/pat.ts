import { parseEspesor, type Calificacion } from '@/lib/espesor'
import type { MedicionPat } from '@/types/sheets'

// Anexo 3: resistencia de puesta a tierra (PAT) en ohmios. Por ahora no hay
// categoría Observado: Aceptado hasta el umbral, Rechazado por encima.
export const UMBRAL_PAT_OHM = 10

// Medición final si existe; si no, la medición inicial.
export function valorPat(m: Pick<MedicionPat, 'medicion_ohm' | 'medicion_final_ohm'>): number | null {
  return parseEspesor(m.medicion_final_ohm) ?? parseEspesor(m.medicion_ohm)
}

export function calificarPat(m: Pick<MedicionPat, 'medicion_ohm' | 'medicion_final_ohm'>): Calificacion | null {
  const v = valorPat(m)
  if (v === null) return null
  return v <= UMBRAL_PAT_OHM ? 'Aceptado' : 'Rechazado'
}
