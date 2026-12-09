'use client'

import { useEffect, useMemo, useState } from 'react'
import { FileDown, FileSpreadsheet, FileText, Trash2 } from 'lucide-react'
import { CONFIG } from '@/lib/config'
import { fetchSheetRows } from '@/lib/sheets/read'
import { postToAppsScript } from '@/lib/sheets/write'
import { useRequireAuth } from '@/lib/auth'
import {
  ANEXO_LABELS,
  ESPESOR_COLUMNS,
  ID_COLUMNS,
  PAT_COLUMNS,
  type AnexoKey,
  type ColumnDef,
  type ConOrden,
} from '@/lib/anexos'
import { exportToCsv, exportToPdf, exportToXlsx } from '@/lib/export'
import UserBar from '@/components/auth/UserBar'
import AppHeader from '@/components/layout/AppHeader'
import AuthState from '@/components/layout/AuthState'
import Card from '@/components/ui/Card'
import TextField from '@/components/ui/TextField'
import Button from '@/components/ui/Button'
import { enriquecerEspesores, type EspesorFila } from '@/lib/espesor'
import type { ComprobacionId, EspesorColumna, MedicionPat, OrdenServicio } from '@/types/sheets'

export const dynamic = 'force-dynamic'

interface Registro {
  id: number
  orden_servicio_id: number
}

interface Datos {
  espesores: ConOrden<EspesorFila>[]
  ids: ConOrden<ComprobacionId>[]
  pat: ConOrden<MedicionPat>[]
}

const ANEXOS: AnexoKey[] = ['espesores', 'ids', 'pat']

const COLUMNS: { [K in AnexoKey]: ColumnDef<Datos[K][number]>[] } = {
  espesores: ESPESOR_COLUMNS,
  ids: ID_COLUMNS,
  pat: PAT_COLUMNS,
}

const FILENAMES: Record<AnexoKey, string> = {
  espesores: 'anexo1_espesor_columnas',
  ids: 'anexo2_comprobacion_id',
  pat: 'anexo3_medicion_pat',
}

function join<T extends Registro>(rows: T[], ordenes: Map<number, OrdenServicio>): ConOrden<T>[] {
  return rows.map((r) => ({ ...r, orden: ordenes.get(r.orden_servicio_id) })).sort((a, b) => b.id - a.id)
}

export default function RegistrosPage() {
  const { session, profile, loading: authLoading, error: authError } = useRequireAuth()
  const [datos, setDatos] = useState<Datos>({ espesores: [], ids: [], pat: [] })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [anexo, setAnexo] = useState<AnexoKey>('espesores')
  const [search, setSearch] = useState('')

  useEffect(() => {
    if (!session) return

    const load = async () => {
      setLoading(true)
      setError(null)
      try {
        const fkIds = { numberFields: ['id', 'orden_servicio_id'] }
        const [ordenes, espesores, ids, pat] = await Promise.all([
          fetchSheetRows<OrdenServicio>(CONFIG.ordenesCsvUrl, { numberFields: ['id'] }),
          fetchSheetRows<EspesorColumna>(CONFIG.espesoresCsvUrl, { numberFields: ['id', 'orden_servicio_id', 'fila'] }),
          fetchSheetRows<ComprobacionId>(CONFIG.idsCsvUrl, fkIds),
          fetchSheetRows<MedicionPat>(CONFIG.patCsvUrl, fkIds),
        ])
        const byId = new Map(ordenes.map((o) => [o.id, o]))
        setDatos({ espesores: join(enriquecerEspesores(espesores), byId), ids: join(ids, byId), pat: join(pat, byId) })
      } catch (err) {
        setError((err as Error).message ?? 'Error al cargar los datos.')
      } finally {
        setLoading(false)
      }
    }

    load()
  }, [session])

  const columns = COLUMNS[anexo] as ColumnDef<Registro>[]
  const rows = datos[anexo] as ConOrden<Registro>[]

  const filteredRows = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return rows
    return rows.filter((row) =>
      columns
        .map((c) => c.value(row))
        .join(' ')
        .toLowerCase()
        .includes(term)
    )
  }, [rows, columns, search])

  const canDelete = (row: ConOrden<Registro>) =>
    profile?.role === 'admin' || (!!session && row.orden?.created_by === session.user.email)

  const handleDelete = async (row: ConOrden<Registro>) => {
    if (!session) return
    if (!window.confirm(`¿Eliminar este registro de la orden ${row.orden?.orden_de_servicio ?? ''}?`)) return

    try {
      await postToAppsScript({ idToken: session.idToken, action: 'delete_registro', anexo, id: row.id })
    } catch (err) {
      window.alert(`No se pudo eliminar: ${(err as Error).message}`)
      return
    }
    setDatos((prev) => ({ ...prev, [anexo]: prev[anexo].filter((r) => r.id !== row.id) }))
  }

  const exportRows = filteredRows as never[]
  const exportColumns = columns as ColumnDef<never>[]

  if (authError || authLoading || !session) return <AuthState error={authError} />

  return (
    <>
      <AppHeader
        title="Registros cargados"
        backHref="/"
        backLabel="Inicio"
        actions={<UserBar email={session.user.email} profile={profile} />}
      />
      <main className="mx-auto max-w-7xl space-y-6 p-6">
        {error && (
          <p className="rounded-fluent border border-danger bg-danger-surface px-4 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <div role="tablist" className="flex flex-wrap gap-2">
          {ANEXOS.map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={anexo === key}
              onClick={() => setAnexo(key)}
              className={`rounded-fluent px-4 py-2 text-sm font-semibold transition-colors ${
                anexo === key
                  ? 'bg-accent text-accent-foreground'
                  : 'border border-border bg-surface text-foreground hover:bg-surface-alt'
              }`}
            >
              {ANEXO_LABELS[key]} ({datos[key].length})
            </button>
          ))}
        </div>

        <Card title="Buscar">
          <TextField
            label="Texto en cualquier columna (orden, empresa, tablero, calle…)"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Card>

        {loading ? (
          <p className="text-sm text-foreground/60">Cargando…</p>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-foreground/60">
                {filteredRows.length} de {rows.length} registros
              </p>
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  icon={<FileSpreadsheet className="h-4 w-4" />}
                  disabled={filteredRows.length === 0}
                  onClick={() => exportToXlsx(exportColumns, exportRows, FILENAMES[anexo], ANEXO_LABELS[anexo])}
                >
                  Descargar .xlsx
                </Button>
                <Button
                  variant="secondary"
                  icon={<FileText className="h-4 w-4" />}
                  disabled={filteredRows.length === 0}
                  onClick={() => exportToCsv(exportColumns, exportRows, FILENAMES[anexo])}
                >
                  Descargar .csv
                </Button>
                <Button
                  variant="secondary"
                  icon={<FileDown className="h-4 w-4" />}
                  disabled={filteredRows.length === 0}
                  onClick={() => exportToPdf(exportColumns, exportRows, FILENAMES[anexo], ANEXO_LABELS[anexo])}
                >
                  Descargar .pdf
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-fluent border border-border">
              <table className="min-w-full text-sm">
                <thead>
                  <tr className="bg-surface-alt text-left">
                    {columns.map((c) => (
                      <th key={c.header} className="px-3 py-2 font-semibold">
                        {c.header}
                      </th>
                    ))}
                    <th className="px-3 py-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRows.map((row, i) => (
                    <tr key={row.id} className={i % 2 === 1 ? 'bg-surface-alt/50' : ''}>
                      {columns.map((c) => (
                        <td key={c.header} className="border-t border-border px-3 py-2">
                          {c.href?.(row) ? (
                            <a
                              href={c.href(row)!}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-accent hover:underline"
                            >
                              Ver foto
                            </a>
                          ) : (
                            c.value(row)
                          )}
                        </td>
                      ))}
                      <td className="border-t border-border px-3 py-2">
                        {canDelete(row) && (
                          <button
                            type="button"
                            onClick={() => handleDelete(row)}
                            aria-label="Eliminar registro"
                            className="text-danger hover:opacity-70"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {filteredRows.length === 0 && (
                    <tr>
                      <td
                        colSpan={columns.length + 1}
                        className="border-t border-border px-2 py-4 text-center text-foreground/60"
                      >
                        No se encontraron resultados.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </>
        )}
      </main>
    </>
  )
}
