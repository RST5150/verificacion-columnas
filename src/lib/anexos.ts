import type { ComprobacionId, MedicionPat, OrdenServicio } from '@/types/sheets'
import { fmtMm, fmtPct, type EspesorFila } from '@/lib/espesor'
import { calificarPat } from '@/lib/pat'
import { evaluarId } from '@/lib/id'

export type AnexoKey = 'espesores' | 'ids' | 'pat'

export const ANEXO_LABELS: Record<AnexoKey, string> = {
  espesores: 'Anexo 1 · Espesor de columnas',
  ids: 'Anexo 2 · Comprobación de ID',
  pat: 'Anexo 3 · Medición de P.A.T.',
}

// Cada fila de un anexo junto con los datos de su orden (join por id).
export type ConOrden<T> = T & { orden: OrdenServicio | undefined }

export interface ColumnDef<T> {
  header: string
  value: (row: ConOrden<T>) => string
  // Si devuelve una URL, el listado muestra la celda como link.
  href?: (row: ConOrden<T>) => string | null
}

const ordenCols = <T,>(): ColumnDef<T>[] => [
  { header: 'Orden', value: (r) => r.orden?.orden_de_servicio ?? '' },
  { header: 'Empresa', value: (r) => r.orden?.empresa ?? '' },
]

export const ESPESOR_COLUMNS: ColumnDef<EspesorFila>[] = [
  ...ordenCols<EspesorFila>(),
  { header: 'Tablero N°', value: (r) => r.tablero_nro },
  { header: 'Columna N°', value: (r) => r.columna_nro },
  { header: 'Serie (altura)', value: (r) => String(r.fila) },
  { header: 'Pos. 1 (mm)', value: (r) => r.pos_1 },
  { header: 'Pos. 2 (mm)', value: (r) => r.pos_2 },
  { header: 'Pos. 3 (mm)', value: (r) => r.pos_3 },
  { header: 'Pos. 4 (mm)', value: (r) => r.pos_4 },
  { header: 'Mín. (mm)', value: (r) => fmtMm(r.min, 1) },
  { header: 'Prom. (mm)', value: (r) => fmtMm(r.prom) },
  { header: 'Pérdida máx.', value: (r) => fmtPct(r.perdidaMax) },
  { header: 'Calificación fila', value: (r) => r.calificacionFila ?? '-' },
  { header: 'Calificación columna', value: (r) => r.calificacionColumna ?? '-' },
]

export const ID_COLUMNS: ColumnDef<ComprobacionId>[] = [
  ...ordenCols<ComprobacionId>(),
  { header: 'Fecha', value: (r) => r.fecha },
  { header: 'Zona', value: (r) => r.zona },
  { header: 'Tablero N°', value: (r) => r.tablero_nro },
  { header: 'Calle', value: (r) => r.calle },
  { header: 'Altura', value: (r) => r.altura },
  { header: 'Plaza/Parque', value: (r) => r.plaza_parque },
  { header: 'ID', value: (r) => r.id_nro },
  { header: 'Marca; Modelo; In', value: (r) => r.detalle_id },
  { header: 'I dif. (mA)', value: (r) => r.i_diferencial_ma },
  { header: 'Prueba 1 (X1) ms', value: (r) => r.prueba1_x1_ms },
  { header: 'Rampa mA', value: (r) => r.prueba2_ma },
  { header: 'Rampa ms', value: (r) => r.prueba2_ms },
  { header: 'Prueba X5 ms', value: (r) => r.prueba5_x5_ms },
  { header: 'Pasó la prueba', value: (r) => evaluarId(r).resultado ?? '-' },
  { header: 'Observaciones', value: (r) => r.observaciones },
  { header: 'Foto del tablero', value: (r) => r.foto_tablero_url ?? '', href: (r) => r.foto_tablero_url || null },
]

export const PAT_COLUMNS: ColumnDef<MedicionPat>[] = [
  ...ordenCols<MedicionPat>(),
  { header: 'Tablero N°', value: (r) => r.tablero_nro },
  { header: 'Columna N°', value: (r) => r.columna_nro },
  { header: 'Medición (Ω)', value: (r) => r.medicion_ohm },
  { header: 'Medición final (Ω)', value: (r) => r.medicion_final_ohm },
  { header: 'Calificación', value: (r) => calificarPat(r) ?? '-' },
  { header: 'Fecha de medición', value: (r) => r.fecha_medicion },
  { header: 'Observaciones', value: (r) => r.observaciones },
  { header: 'Total jabalinas', value: (r) => r.total_jabalinas },
]
