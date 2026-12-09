'use client'

import { useEffect, useMemo, useState } from 'react'
import { CONFIG } from '@/lib/config'
import { fetchSheetRows } from '@/lib/sheets/read'
import { useRequireAuth } from '@/lib/auth'
import { buildDashboardData } from '@/lib/dashboard'
import { UMBRAL_PAT_OHM } from '@/lib/pat'
import { fmtMm, fmtPct, UMBRAL_OBSERVADO, UMBRAL_RECHAZADO, ESPESOR_NOMINAL } from '@/lib/espesor'
import UserBar from '@/components/auth/UserBar'
import AppHeader from '@/components/layout/AppHeader'
import AuthState from '@/components/layout/AuthState'
import Card from '@/components/ui/Card'
import Select from '@/components/ui/Select'
import TextField from '@/components/ui/TextField'
import InfoTooltip from '@/components/ui/InfoTooltip'
import StatTile from '@/components/dashboard/StatTile'
import HorizontalBarChart from '@/components/dashboard/HorizontalBarChart'
import StackedBarChart from '@/components/dashboard/StackedBarChart'
import type { ComprobacionId, EspesorColumna, MedicionPat, OrdenServicio } from '@/types/sheets'

export const dynamic = 'force-dynamic'

const n = (x: number) => x.toLocaleString('es-AR')

const Titulo = ({ children, info }: { children: string; info: string }) => (
  <span className="inline-flex items-center gap-1">
    {children}
    <InfoTooltip text={info} />
  </span>
)

export default function DashboardPage() {
  const { session, profile, loading: authLoading, error: authError } = useRequireAuth()
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([])
  const [espesores, setEspesores] = useState<EspesorColumna[]>([])
  const [ids, setIds] = useState<ComprobacionId[]>([])
  const [pat, setPat] = useState<MedicionPat[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [empresa, setEmpresa] = useState('todos')
  const [fechaDesde, setFechaDesde] = useState('')
  const [fechaHasta, setFechaHasta] = useState('')

  useEffect(() => {
    if (!session) return

    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const fk = { numberFields: ['id', 'orden_servicio_id'] }
        const [o, e, i, p] = await Promise.all([
          fetchSheetRows<OrdenServicio>(CONFIG.ordenesCsvUrl, { numberFields: ['id'] }),
          fetchSheetRows<EspesorColumna>(CONFIG.espesoresCsvUrl, { numberFields: ['id', 'orden_servicio_id', 'fila'] }),
          fetchSheetRows<ComprobacionId>(CONFIG.idsCsvUrl, { ...fk, booleanFields: ['paso_prueba'] }),
          fetchSheetRows<MedicionPat>(CONFIG.patCsvUrl, fk),
        ])
        setOrdenes(o)
        setEspesores(e)
        setIds(i)
        setPat(p)
      } catch (err) {
        setError((err as Error).message ?? 'Error al cargar los datos.')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [session])

  const empresas = useMemo(() => [...new Set(ordenes.map((o) => o.empresa).filter(Boolean))].sort(), [ordenes])

  const data = useMemo(
    () => buildDashboardData(ordenes, espesores, ids, pat, { empresa, fechaDesde, fechaHasta }),
    [ordenes, espesores, ids, pat, empresa, fechaDesde, fechaHasta]
  )

  if (authError || authLoading || !session) return <AuthState error={authError} />

  const califItems = [
    { key: 'Aceptado', label: 'Aceptado', value: data.califColumnas.Aceptado, color: 'var(--success)' },
    { key: 'Observado', label: 'Observado', value: data.califColumnas.Observado, color: 'var(--warning)' },
    { key: 'Rechazado', label: 'Rechazado', value: data.califColumnas.Rechazado, color: 'var(--danger)' },
  ].map((i) => ({ ...i, displayValue: n(i.value) }))

  const califPatItems = [
    { key: 'Aceptado', label: 'Aceptado', value: data.califPat.aceptado, color: 'var(--success)' },
    { key: 'Rechazado', label: 'Rechazado', value: data.califPat.rechazado, color: 'var(--danger)' },
  ].map((i) => ({ ...i, displayValue: n(i.value) }))

  return (
    <>
      <AppHeader
        title="Dashboard"
        backHref="/"
        backLabel="Inicio"
        actions={<UserBar email={session.user.email} profile={profile} />}
      />
      <main className="mx-auto max-w-6xl space-y-6 p-6">
        {error && (
          <p className="rounded-fluent border border-danger bg-danger-surface px-4 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <Card title="Filtros">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Select label="Empresa" value={empresa} onChange={(e) => setEmpresa(e.target.value)}>
              <option value="todos">Todas</option>
              {empresas.map((e) => (
                <option key={e} value={e}>
                  {e}
                </option>
              ))}
            </Select>
            <TextField
              label="Cargadas desde"
              type="date"
              value={fechaDesde}
              onChange={(e) => setFechaDesde(e.target.value)}
            />
            <TextField
              label="Cargadas hasta"
              type="date"
              value={fechaHasta}
              onChange={(e) => setFechaHasta(e.target.value)}
            />
          </div>
        </Card>

        {loading ? (
          <p className="text-sm text-foreground/60">Cargando…</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
              <StatTile
                label="Órdenes de servicio"
                value={n(data.totalOrdenes)}
                info="Órdenes cargadas según los filtros elegidos arriba (la fecha es la de carga en el sistema)."
              />
              <StatTile
                label="Columnas con espesor medido"
                value={n(data.totalColumnas)}
                hint="Anexo 1"
                info="Columnas distintas (por orden, tablero y N° de columna) con su matriz de espesores cargada."
              />
              <StatTile
                label="IDs que pasaron la prueba"
                value={data.pctIdsAprobados === null ? '-' : `${data.pctIdsAprobados.toFixed(0)}%`}
                hint={`${n(data.totalIds)} IDs probados · Anexo 2`}
                info="Porcentaje de interruptores diferenciales con resultado cargado que pasaron la prueba. No cuenta los que quedaron sin dato."
              />
              <StatTile
                label="PAT promedio"
                value={data.patPromedio === null ? '-' : `${fmtMm(data.patPromedio, 1)} Ω`}
                hint={`${n(data.totalMedicionesPat)} mediciones · Anexo 3`}
                info="Resistencia promedio de puesta a tierra. Usa la medición final y, si no la hay, la medición inicial."
              />
            </div>

            <Card
              title={
                <Titulo
                  info={`Cada columna se califica según su peor valor: pérdida de espesor respecto del nominal (${fmtMm(
                    ESPESOR_NOMINAL,
                    1
                  )} mm). Aceptado hasta ${UMBRAL_OBSERVADO} %, Observado hasta ${UMBRAL_RECHAZADO} %, Rechazado por encima.`}
                >
                  Calificación de columnas (Anexo 1)
                </Titulo>
              }
            >
              {data.totalColumnas === 0 ? (
                <p className="text-sm text-foreground/60">No hay columnas para los filtros seleccionados.</p>
              ) : (
                <HorizontalBarChart
                  labelWidth={110}
                  maxValue={Math.max(...califItems.map((i) => i.value))}
                  items={califItems}
                />
              )}
            </Card>

            <Card
              title={
                <Titulo info="Para cada zona, cuántos interruptores diferenciales pasaron la prueba, cuántos no y cuántos quedaron sin dato.">
                  Resultado de pruebas de ID por zona (Anexo 2)
                </Titulo>
              }
            >
              <div className="mb-3 flex flex-wrap gap-4 text-xs text-foreground/60">
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full" style={{ background: 'var(--accent)' }} /> Pasó
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-foreground/30" /> No pasó
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="inline-block h-2.5 w-2.5 rounded-full bg-foreground/10" /> Sin dato
                </span>
              </div>
              {data.idsPorZona.length === 0 ? (
                <p className="text-sm text-foreground/60">No hay pruebas de ID para los filtros seleccionados.</p>
              ) : (
                <StackedBarChart labelWidth={110} items={data.idsPorZona} />
              )}
            </Card>

            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              <StatTile
                label="Mediciones de PAT"
                value={n(data.totalMedicionesPat)}
                info="Cantidad de columnas con medición de puesta a tierra cargada."
              />
              <StatTile
                label="PAT máxima"
                value={data.patMaximo === null ? '-' : `${fmtMm(data.patMaximo, 1)} Ω`}
                info="La resistencia de puesta a tierra más alta medida (la peor), con los filtros elegidos."
              />
              <StatTile
                label="Jabalinas colocadas"
                value={n(data.totalJabalinas)}
                info="Suma del total de jabalinas informado por tablero en el Anexo 3."
              />
            </div>

            <Card
              title={
                <Titulo info={`Cada medición se califica por su valor final (o el inicial si no hay final): Aceptado hasta ${UMBRAL_PAT_OHM} Ω, Rechazado por encima. Por ahora no hay categoría Observado.`}>
                  Calificación de PAT (Anexo 3)
                </Titulo>
              }
            >
              {data.totalMedicionesPat === 0 ? (
                <p className="text-sm text-foreground/60">No hay mediciones para los filtros seleccionados.</p>
              ) : (
                <>
                  <HorizontalBarChart
                    labelWidth={110}
                    maxValue={Math.max(...califPatItems.map((i) => i.value))}
                    items={califPatItems}
                  />
                  <p className="mt-2 text-xs text-foreground/60">
                    {data.pctPatAceptadas === null ? '-' : fmtPct(data.pctPatAceptadas)} de las mediciones están dentro
                    del límite de {UMBRAL_PAT_OHM} Ω.
                  </p>
                </>
              )}
            </Card>

            <Card
              title={
                <Titulo info="Compara a las empresas entre sí con los mismos indicadores. Los porcentajes se calculan solo con datos cargados.">
                  Comparativa por empresa
                </Titulo>
              }
            >
              {data.porEmpresa.length === 0 ? (
                <p className="text-sm text-foreground/60">No hay datos para los filtros seleccionados.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="min-w-full text-sm">
                    <thead>
                      <tr className="bg-surface-alt text-left">
                        <th className="px-3 py-2 font-semibold">Empresa</th>
                        <th className="px-3 py-2 font-semibold">Órdenes</th>
                        <th className="px-3 py-2 font-semibold">Columnas medidas</th>
                        <th className="px-3 py-2 font-semibold">Columnas rechazadas</th>
                        <th className="px-3 py-2 font-semibold">IDs probados</th>
                        <th className="px-3 py-2 font-semibold">IDs aprobados</th>
                        <th className="px-3 py-2 font-semibold">PAT promedio</th>
                        <th className="px-3 py-2 font-semibold">PAT rechazadas</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.porEmpresa.map((e) => (
                        <tr key={e.empresa}>
                          <td className="border-t border-border px-3 py-2 font-semibold">{e.empresa}</td>
                          <td className="border-t border-border px-3 py-2">{n(e.ordenes)}</td>
                          <td className="border-t border-border px-3 py-2">{n(e.columnas)}</td>
                          <td className="border-t border-border px-3 py-2">{fmtPct(e.pctColumnasRechazadas)}</td>
                          <td className="border-t border-border px-3 py-2">{n(e.idsProbados)}</td>
                          <td className="border-t border-border px-3 py-2">{fmtPct(e.pctIdsAprobados)}</td>
                          <td className="border-t border-border px-3 py-2">
                            {e.patPromedio === null ? '-' : `${fmtMm(e.patPromedio, 1)} Ω`}
                          </td>
                          <td className="border-t border-border px-3 py-2">{fmtPct(e.pctPatRechazadas)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>

            <p className="text-sm text-foreground/60">
              Para ver el detalle fila por fila,{' '}
              <a href="/ordenes" className="text-accent hover:underline">
                consultá los registros cargados
              </a>
              .
            </p>
          </>
        )}
      </main>
    </>
  )
}
