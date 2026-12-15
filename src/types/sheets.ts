// Filas tal como llegan de las hojas de Google Sheets (CSV publicado).
// Dominio: Programa de Mitigación del Riesgo Eléctrico (Anexos 1, 2 y 3).

// Cabecera común a los tres anexos (hoja "Ordenes").
export interface OrdenServicio {
  id: number
  orden_de_servicio: string
  empresa: string
  created_by: string | null
  created_at: string
}

// Anexo 1 - Espesor de columnas (hoja "EspesorColumnas"). Cada fila del Sheet
// es una serie (altura 1-4, la 1 es la más alta) de la matriz 4x4 de una
// columna; pos_1..pos_4 son los 4 puntos medidos en esa altura, en mm.
export interface EspesorColumna {
  id: number
  orden_servicio_id: number
  tablero_nro: string
  columna_nro: string
  fila: number
  pos_1: string
  pos_2: string
  pos_3: string
  pos_4: string
}

// Anexo 2 - Comprobación de ID (hoja "ComprobacionID"). Una fila por ID
// probado; los datos del tablero se repiten en cada fila. El resultado
// (pasó / no pasó) no se guarda: se calcula con lib/id.ts.
export interface ComprobacionId {
  id: number
  orden_servicio_id: number
  fecha: string
  zona: string
  tablero_nro: string
  calle: string
  altura: string
  plaza_parque: string
  id_nro: string
  detalle_id: string // marca; modelo; In
  i_diferencial_ma: string // IΔn: 30 o 300
  prueba1_x1_ms: string
  prueba2_ma: string // rampa: corriente de disparo
  prueba2_ms: string // rampa: tiempo de disparo
  prueba5_x5_ms: string
  observaciones: string
  foto_tablero_url: string // foto del tablero en Drive (se repite en cada ID del tablero)
}

// Anexo 3 - Medición de P.A.T. (hoja "MedicionesPAT"). total_jabalinas es
// único por tablero pero se repite en cada fila de ese tablero.
export interface MedicionPat {
  id: number
  orden_servicio_id: number
  tablero_nro: string
  columna_nro: string
  medicion_ohm: string
  medicion_final_ohm: string
  fecha_medicion: string
  observaciones: string
  total_jabalinas: string
}

export interface Usuario {
  email: string
  role: 'user' | 'admin'
}
