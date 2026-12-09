import { parseEspesor } from '@/lib/espesor'

// Anexo 2: criterio de aprobación de interruptores diferenciales (ID), según
// "tiempo máximo de disparo admitido en ID". IΔn es la corriente diferencial
// nominal del ID (30 o 300 mA).
export const ID_T_MAX_X1_MS = 300 // disparo a 1 x IΔn
export const ID_T_MAX_X5_MS = 40 // disparo a 5 x IΔn
export const ID_T_MAX_RAMPA_MS = 300 // tiempo de disparo en la prueba de rampa
export const RAMPA_MIN_FACTOR = 0.5 // la rampa debe disparar entre 0,5 x IΔn y IΔn

export type ResultadoId = 'Pasó' | 'No pasó'

export interface PruebasId {
  i_diferencial_ma: string
  prueba1_x1_ms: string
  prueba2_ma: string
  prueba2_ms: string
  prueba5_x5_ms: string
}

export interface EvaluacionId {
  // null = faltan datos para decidir (ni falla ninguna prueba, ni están todas).
  resultado: ResultadoId | null
  fallas: string[]
}

type Lectura = { tipo: 'vacio' } | { tipo: 'texto' } | { tipo: 'num'; valor: number }

// Un valor no numérico (ej. "OL", fuera de rango del instrumento) es una
// lectura presente pero inválida: cuenta como falla, no como dato faltante.
function leer(value: string): Lectura {
  if (!String(value ?? '').trim()) return { tipo: 'vacio' }
  const n = parseEspesor(value)
  return n === null ? { tipo: 'texto' } : { tipo: 'num', valor: n }
}

export function evaluarId(r: PruebasId): EvaluacionId {
  const fallas: string[] = []
  const inDif = parseEspesor(r.i_diferencial_ma)
  const x1 = leer(r.prueba1_x1_ms)
  const x5 = leer(r.prueba5_x5_ms)
  const rMa = leer(r.prueba2_ma)
  const rMs = leer(r.prueba2_ms)

  const maxMs = (l: Lectura, max: number, nombre: string) => {
    if (l.tipo === 'texto') fallas.push(`${nombre}: fuera de rango`)
    else if (l.tipo === 'num' && l.valor > max) fallas.push(`${nombre}: ${l.valor} ms supera ${max} ms`)
  }
  maxMs(x1, ID_T_MAX_X1_MS, 'Prueba X1')
  maxMs(x5, ID_T_MAX_X5_MS, 'Prueba X5')
  maxMs(rMs, ID_T_MAX_RAMPA_MS, 'Rampa (tiempo)')

  if (rMa.tipo === 'texto') fallas.push('Rampa (corriente): fuera de rango')
  else if (rMa.tipo === 'num' && inDif !== null) {
    if (rMa.valor < RAMPA_MIN_FACTOR * inDif || rMa.valor > inDif) {
      fallas.push(`Rampa (corriente): ${rMa.valor} mA fuera de ${RAMPA_MIN_FACTOR * inDif}–${inDif} mA`)
    }
  }

  if (fallas.length > 0) return { resultado: 'No pasó', fallas }

  // Para aprobar hacen falta las pruebas del Anexo 2 (X1 y rampa) y el IΔn;
  // la X5 es opcional pero, si está cargada, ya se verificó arriba.
  const completo = x1.tipo === 'num' && rMa.tipo === 'num' && rMs.tipo === 'num' && inDif !== null
  return { resultado: completo ? 'Pasó' : null, fallas }
}
