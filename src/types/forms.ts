// Borradores de formulario (estado del cliente antes de guardar).

export interface OrdenDraft {
  orden_de_servicio: string
  empresa: string
}

export const emptyOrden: OrdenDraft = { orden_de_servicio: '', empresa: '' }

// --- Anexo 1: espesor de columnas -----------------------------------------

export const POSICIONES = 4
export const SERIES_ESPESOR = 4

// lecturas[serie (altura)][posición], en mm, como texto para tolerar coma decimal.
export type LecturasEspesor = string[][]

export const emptyLecturas = (): LecturasEspesor =>
  Array.from({ length: SERIES_ESPESOR }, () => Array.from({ length: POSICIONES }, () => ''))

export interface EspesorDraft {
  clientId: string
  tablero_nro: string
  columna_nro: string
  lecturas: LecturasEspesor
}

// --- Anexo 2: comprobación de ID -------------------------------------------

export interface IdRowDraft {
  clientId: string
  id_nro: string
  detalle_id: string
  i_diferencial_ma: string
  prueba1_x1_ms: string
  prueba2_ma: string
  prueba2_ms: string
  prueba5_x5_ms: string
  observaciones: string
}

export interface TableroIdDraft {
  clientId: string
  fecha: string
  zona: string
  tablero_nro: string
  calle: string
  altura: string
  plaza_parque: string
  foto: string | null // data URL JPEG ya comprimida
  ids: IdRowDraft[]
}

// --- Anexo 3: medición de P.A.T. --------------------------------------------

export interface PatRowDraft {
  clientId: string
  columna_nro: string
  medicion_ohm: string
  medicion_final_ohm: string
  fecha_medicion: string
  observaciones: string
}

export interface TableroPatDraft {
  clientId: string
  tablero_nro: string
  total_jabalinas: string
  mediciones: PatRowDraft[]
}
