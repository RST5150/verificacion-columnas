import type { EspesorColumna } from '@/types/sheets'

// Anexo 1: matriz 4x4 de espesores en mm. Cada FILA es una serie (altura; la
// 1 es la más alta y se asume sin corrosión). Cada COLUMNA es una posición,
// la misma en las 4 alturas. Criterio (protocolo 6.1, Ø < 200 mm), según la
// pérdida respecto del espesor nominal En.

export const ESPESOR_NOMINAL = 5 // En, mm

export type Calificacion = 'Aceptado' | 'Observado' | 'Rechazado'

export const UMBRAL_OBSERVADO = 20 // % de pérdida: hasta acá es Aceptado
export const UMBRAL_RECHAZADO = 30 // % de pérdida: por encima es Rechazado

const ORDEN: Calificacion[] = ['Aceptado', 'Observado', 'Rechazado']

export function peor(a: Calificacion | null, b: Calificacion | null): Calificacion | null {
  if (!a) return b
  if (!b) return a
  return ORDEN.indexOf(a) >= ORDEN.indexOf(b) ? a : b
}

export function parseEspesor(value: string | number | null | undefined): number | null {
  const s = String(value ?? '').trim().replace(',', '.')
  if (s === '') return null
  const n = Number(s)
  return Number.isNaN(n) ? null : n
}

const round1 = (n: number) => Math.round(n * 10) / 10
const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)

function calificar(perdida: number): Calificacion {
  if (perdida > UMBRAL_RECHAZADO) return 'Rechazado'
  if (perdida > UMBRAL_OBSERVADO) return 'Observado'
  return 'Aceptado'
}

export interface FilaResultado {
  valores: (number | null)[]
  min: number | null
  prom: number | null
  perdidaMax: number | null // %
  calificacion: Calificacion | null
  celdas: (Calificacion | null)[]
}

export interface ResultadoEspesor {
  referencia: number // En
  filas: FilaResultado[]
  promColumnas: (number | null)[] // promedio de cada posición en las 4 alturas
  calificacion: Calificacion | null // peor de todas las filas
}

export function calcularEspesor(lecturas: (string | number | null)[][]): ResultadoEspesor {
  const matriz = lecturas.map((fila) => fila.map(parseEspesor))
  const referencia = ESPESOR_NOMINAL

  const filas: FilaResultado[] = matriz.map((valores) => {
    const presentes = valores.filter((v): v is number => v !== null)
    const celdas = valores.map((v) => {
      if (v === null || referencia === null || referencia <= 0) return null
      return calificar(round1(Math.max(0, ((referencia - v) / referencia) * 100)))
    })
    const min = presentes.length ? Math.min(...presentes) : null
    const prom = avg(presentes)
    const perdidaMax =
      min === null || referencia === null || referencia <= 0
        ? null
        : round1(Math.max(0, ((referencia - min) / referencia) * 100))
    return {
      valores,
      min,
      prom,
      perdidaMax,
      calificacion: celdas.reduce<Calificacion | null>((acc, c) => peor(acc, c), null),
      celdas,
    }
  })

  const nPos = Math.max(0, ...matriz.map((f) => f.length))
  const promColumnas = Array.from({ length: nPos }, (_, j) =>
    avg(matriz.map((f) => f[j]).filter((v): v is number => v !== null && v !== undefined))
  )

  return {
    referencia,
    filas,
    promColumnas,
    calificacion: filas.reduce<Calificacion | null>((acc, f) => peor(acc, f.calificacion), null),
  }
}

// Formato argentino: coma decimal.
// El epsilon evita que 4.275 (en coma flotante 4.27499…) se redondee a 4,27.
export const fmtMm = (n: number | null, dec = 2) =>
  n === null ? '-' : (Math.round(n * 10 ** dec + 1e-9) / 10 ** dec).toFixed(dec).replace('.', ',')
export const fmtPct = (n: number | null) => (n === null ? '-' : `${n.toFixed(1).replace('.', ',')} %`)

// --- Listado: el Sheet guarda una fila por altura; acá se agrupan por
// (orden, tablero, columna) para calcular los resultados de cada columna. ---

export interface EspesorFila extends EspesorColumna {
  min: number | null
  prom: number | null
  perdidaMax: number | null
  calificacionFila: Calificacion | null
  calificacionColumna: Calificacion | null
}

export function enriquecerEspesores(rows: EspesorColumna[]): EspesorFila[] {
  const grupos = new Map<string, EspesorColumna[]>()
  for (const r of rows) {
    const key = `${r.orden_servicio_id}|${r.tablero_nro}|${r.columna_nro}`
    grupos.set(key, [...(grupos.get(key) ?? []), r])
  }

  const out: EspesorFila[] = []
  for (const grupo of grupos.values()) {
    const ordenadas = [...grupo].sort((a, b) => a.fila - b.fila)
    const res = calcularEspesor(ordenadas.map((r) => [r.pos_1, r.pos_2, r.pos_3, r.pos_4]))
    ordenadas.forEach((r, i) => {
      out.push({
        ...r,
        min: res.filas[i].min,
        prom: res.filas[i].prom,
        perdidaMax: res.filas[i].perdidaMax,
        calificacionFila: res.filas[i].calificacion,
        calificacionColumna: res.calificacion,
      })
    })
  }
  return out
}
