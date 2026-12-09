import { enriquecerEspesores, parseEspesor, type Calificacion } from '@/lib/espesor'
import { evaluarId } from '@/lib/id'
import { calificarPat, valorPat } from '@/lib/pat'
import type { ComprobacionId, EspesorColumna, MedicionPat, OrdenServicio } from '@/types/sheets'

export interface Filtros {
  empresa?: string // 'todos' o vacío = sin filtro
  fechaDesde?: string // sobre la fecha de carga de la orden
  fechaHasta?: string
}

export interface EmpresaResumen {
  empresa: string
  ordenes: number
  columnas: number
  pctColumnasRechazadas: number | null
  idsProbados: number
  pctIdsAprobados: number | null
  patPromedio: number | null
  pctPatRechazadas: number | null
}

export interface DashboardData {
  totalOrdenes: number
  totalColumnas: number
  califColumnas: Record<Calificacion, number>
  totalIds: number
  pctIdsAprobados: number | null
  idsPorZona: { key: string; label: string; si: number; no: number; nulo: number; total: number }[]
  totalMedicionesPat: number
  patPromedio: number | null
  patMaximo: number | null
  califPat: { aceptado: number; rechazado: number }
  pctPatAceptadas: number | null
  totalJabalinas: number
  porEmpresa: EmpresaResumen[]
}

const avg = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null)
const pct = (n: number, total: number) => (total === 0 ? null : (n / total) * 100)

// created_at es ISO (toISOString del Apps Script): los primeros 10 caracteres
// son yyyy-mm-dd, comparables como texto con los <input type="date">.
function ordenPasaFiltros(o: OrdenServicio, f: Filtros): boolean {
  if (f.empresa && f.empresa !== 'todos' && o.empresa !== f.empresa) return false
  const fecha = (o.created_at ?? '').slice(0, 10)
  if (f.fechaDesde && (!fecha || fecha < f.fechaDesde)) return false
  if (f.fechaHasta && (!fecha || fecha > f.fechaHasta)) return false
  return true
}

export function buildDashboardData(
  ordenes: OrdenServicio[],
  espesores: EspesorColumna[],
  ids: ComprobacionId[],
  pat: MedicionPat[],
  filtros: Filtros
): DashboardData {
  const ordenesOk = ordenes.filter((o) => ordenPasaFiltros(o, filtros))
  const ordenIds = new Set(ordenesOk.map((o) => o.id))
  const empresaDe = new Map(ordenesOk.map((o) => [o.id, o.empresa]))

  // Una columna = (orden, tablero, columna); su calificación es la peor de sus series.
  const columnas = new Map<string, { orden: number; calif: Calificacion | null }>()
  for (const e of enriquecerEspesores(espesores.filter((r) => ordenIds.has(r.orden_servicio_id)))) {
    columnas.set(`${e.orden_servicio_id}|${e.tablero_nro}|${e.columna_nro}`, {
      orden: e.orden_servicio_id,
      calif: e.calificacionColumna,
    })
  }
  const califColumnas: Record<Calificacion, number> = { Aceptado: 0, Observado: 0, Rechazado: 0 }
  for (const c of columnas.values()) if (c.calif) califColumnas[c.calif]++

  const idsOk = ids.filter((r) => ordenIds.has(r.orden_servicio_id))
  const resultadoId = new Map(idsOk.map((r) => [r.id, evaluarId(r).resultado]))
  const idsConResultado = idsOk.filter((r) => resultadoId.get(r.id) !== null)
  const idsAprobados = idsConResultado.filter((r) => resultadoId.get(r.id) === 'Pasó').length

  const zonas = new Map<string, { si: number; no: number; nulo: number }>()
  for (const r of idsOk) {
    const zona = r.zona.trim() || 'Sin zona'
    const z = zonas.get(zona) ?? { si: 0, no: 0, nulo: 0 }
    const res = resultadoId.get(r.id)
    if (res === 'Pasó') z.si++
    else if (res === 'No pasó') z.no++
    else z.nulo++
    zonas.set(zona, z)
  }

  const patOk = pat.filter((r) => ordenIds.has(r.orden_servicio_id))
  const patValores = patOk.map(valorPat).filter((v): v is number => v !== null)
  const patCalif = patOk.map(calificarPat).filter((c): c is Calificacion => c !== null)
  const patAceptadas = patCalif.filter((c) => c === 'Aceptado').length

  // total_jabalinas se repite en cada fila de un tablero: contarlo una vez.
  const jabalinasPorTablero = new Map<string, number>()
  for (const r of patOk) {
    jabalinasPorTablero.set(`${r.orden_servicio_id}|${r.tablero_nro}`, parseEspesor(r.total_jabalinas) ?? 0)
  }

  const empresas = [...new Set(ordenesOk.map((o) => o.empresa))].sort()
  const porEmpresa: EmpresaResumen[] = empresas.map((empresa) => {
    const cols = [...columnas.values()].filter((c) => empresaDe.get(c.orden) === empresa)
    const idsE = idsOk.filter((r) => empresaDe.get(r.orden_servicio_id) === empresa && resultadoId.get(r.id) !== null)
    const patEmpresa = patOk.filter((r) => empresaDe.get(r.orden_servicio_id) === empresa)
    const patE = patEmpresa.map(valorPat).filter((v): v is number => v !== null)
    const patCalifE = patEmpresa.map(calificarPat).filter((c): c is Calificacion => c !== null)
    return {
      empresa,
      ordenes: ordenesOk.filter((o) => o.empresa === empresa).length,
      columnas: cols.length,
      pctColumnasRechazadas: pct(cols.filter((c) => c.calif === 'Rechazado').length, cols.length),
      idsProbados: idsE.length,
      pctIdsAprobados: pct(idsE.filter((r) => resultadoId.get(r.id) === 'Pasó').length, idsE.length),
      patPromedio: avg(patE),
      pctPatRechazadas: pct(patCalifE.filter((c) => c === 'Rechazado').length, patCalifE.length),
    }
  })

  return {
    totalOrdenes: ordenesOk.length,
    totalColumnas: columnas.size,
    califColumnas,
    totalIds: idsOk.length,
    pctIdsAprobados: pct(idsAprobados, idsConResultado.length),
    idsPorZona: [...zonas.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([zona, z]) => ({ key: zona, label: zona, ...z, total: z.si + z.no + z.nulo })),
    totalMedicionesPat: patOk.length,
    patPromedio: avg(patValores),
    patMaximo: patValores.length ? Math.max(...patValores) : null,
    califPat: { aceptado: patAceptadas, rechazado: patCalif.length - patAceptadas },
    pctPatAceptadas: pct(patAceptadas, patCalif.length),
    totalJabalinas: [...jabalinasPorTablero.values()].reduce((a, b) => a + b, 0),
    porEmpresa,
  }
}
