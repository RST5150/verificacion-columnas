'use client'

import { useEffect, useMemo, useState } from 'react'
import { Save } from 'lucide-react'
import { CONFIG } from '@/lib/config'
import { fetchSheetRows } from '@/lib/sheets/read'
import { postToAppsScript } from '@/lib/sheets/write'
import { dataUrlToBase64 } from '@/lib/imagen'
import { useRequireAuth } from '@/lib/auth'
import UserBar from '@/components/auth/UserBar'
import AppHeader from '@/components/layout/AppHeader'
import AuthState from '@/components/layout/AuthState'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import TextField from '@/components/ui/TextField'
import Select from '@/components/ui/Select'
import Anexo1Section from '@/components/anexos/Anexo1Section'
import Anexo2Section from '@/components/anexos/Anexo2Section'
import Anexo3Section from '@/components/anexos/Anexo3Section'
import {
  emptyOrden,
  type EspesorDraft,
  type OrdenDraft,
  type TableroIdDraft,
  type TableroPatDraft,
} from '@/types/forms'
import type { OrdenServicio } from '@/types/sheets'

export const dynamic = 'force-dynamic'

export default function NuevaOrdenPage() {
  const { session, profile, loading, error: authError } = useRequireAuth()
  const [orden, setOrden] = useState<OrdenDraft>(emptyOrden)
  const [espesores, setEspesores] = useState<EspesorDraft[]>([])
  const [tablerosId, setTablerosId] = useState<TableroIdDraft[]>([])
  const [tablerosPat, setTablerosPat] = useState<TableroPatDraft[]>([])
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)

  // 'nueva' crea la orden; 'existente' agrega anexos a una orden ya cargada.
  const [modo, setModo] = useState<'nueva' | 'existente'>('nueva')
  const [ordenes, setOrdenes] = useState<OrdenServicio[] | null>(null)
  const [ordenElegida, setOrdenElegida] = useState('')

  useEffect(() => {
    if (!session || modo !== 'existente' || ordenes !== null) return
    fetchSheetRows<OrdenServicio>(CONFIG.ordenesCsvUrl, { numberFields: ['id'] })
      .then((rows) => setOrdenes(rows.sort((a, b) => b.id - a.id)))
      .catch((err: Error) => setError(err.message))
  }, [session, modo, ordenes])

  // Mismo criterio que el Apps Script: solo un admin o quien creó la orden.
  const ordenesDisponibles = useMemo(
    () =>
      (ordenes ?? []).filter(
        (o) => profile?.role === 'admin' || (o.created_by ?? '').toLowerCase() === session?.user.email.toLowerCase()
      ),
    [ordenes, profile, session]
  )

  const missingFields = [
    modo === 'nueva' && orden.orden_de_servicio.trim() === '' && 'orden de servicio',
    modo === 'nueva' && orden.empresa.trim() === '' && 'empresa',
    modo === 'existente' && ordenElegida === '' && 'elegir la orden',
    espesores.length + tablerosId.length + tablerosPat.length === 0 && 'cargar al menos un registro en algún anexo',
  ].filter((v): v is string => v !== false)

  const isValid = missingFields.length === 0

  const handleSubmit = async () => {
    if (!isValid || !session) return
    setSubmitting(true)
    setError(null)

    try {
      await postToAppsScript({
        idToken: session.idToken,
        ...(modo === 'nueva'
          ? {
              action: 'create_orden',
              orden: { orden_de_servicio: orden.orden_de_servicio.trim(), empresa: orden.empresa.trim() },
            }
          : { action: 'add_registros', orden_servicio_id: Number(ordenElegida) }),
        // Una fila por (columna, fila de la grilla): pos_1..pos_4.
        espesores: espesores.flatMap((e) =>
          e.lecturas.map((fila, i) => ({
            tablero_nro: e.tablero_nro,
            columna_nro: e.columna_nro,
            fila: i + 1,
            pos_1: fila[0],
            pos_2: fila[1],
            pos_3: fila[2],
            pos_4: fila[3],
          }))
        ),
        // Los datos del tablero se repiten en cada ID.
        ids: tablerosId.flatMap((t) =>
          t.ids.map((r) => ({
            fecha: t.fecha,
            zona: t.zona,
            tablero_nro: t.tablero_nro,
            calle: t.calle,
            altura: t.altura,
            plaza_parque: t.plaza_parque,
            id_nro: r.id_nro,
            detalle_id: r.detalle_id,
            i_diferencial_ma: r.i_diferencial_ma,
            prueba1_x1_ms: r.prueba1_x1_ms,
            prueba2_ma: r.prueba2_ma,
            prueba2_ms: r.prueba2_ms,
            prueba5_x5_ms: r.prueba5_x5_ms,
            observaciones: r.observaciones,
            foto_key: t.foto ? t.clientId : '',
          }))
        ),
        // Una foto por tablero; el Apps Script la sube a Drive y guarda el link.
        fotos: tablerosId
          .filter((t) => t.foto)
          .map((t) => ({ key: t.clientId, mime: 'image/jpeg', data: dataUrlToBase64(t.foto!) })),
        pat: tablerosPat.flatMap((t) =>
          t.mediciones.map((m) => ({
            tablero_nro: t.tablero_nro,
            columna_nro: m.columna_nro,
            medicion_ohm: m.medicion_ohm,
            medicion_final_ohm: m.medicion_final_ohm,
            fecha_medicion: m.fecha_medicion,
            observaciones: m.observaciones,
            total_jabalinas: t.total_jabalinas,
          }))
        ),
      })
    } catch (err) {
      setError(`No se pudo guardar: ${(err as Error).message}`)
      setSubmitting(false)
      return
    }

    setOrden(emptyOrden)
    setOrdenElegida('')
    setEspesores([])
    setTablerosId([])
    setTablerosPat([])
    setSuccess(true)
    setSubmitting(false)
    // La orden recién creada tiene que aparecer en la lista de existentes.
    setOrdenes(null)
  }

  if (authError || loading || !session) return <AuthState error={authError} />

  return (
    <>
      <AppHeader
        title="Cargar orden de servicio"
        backHref="/ordenes"
        backLabel="Ver registros cargados"
        actions={<UserBar email={session.user.email} profile={profile} />}
      />
      <main className="mx-auto max-w-5xl space-y-6 p-6">
        {success && (
          <p className="rounded-fluent border border-success bg-success-surface px-4 py-2 text-sm text-success">
            Guardado correctamente.
          </p>
        )}
        {error && (
          <p className="rounded-fluent border border-danger bg-danger-surface px-4 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <Card title="Orden de servicio">
          <div className="flex flex-col gap-4">
            <div role="radiogroup" aria-label="Tipo de carga" className="flex flex-wrap gap-4 text-sm">
              {(
                [
                  ['nueva', 'Orden nueva'],
                  ['existente', 'Agregar a una orden existente'],
                ] as const
              ).map(([value, label]) => (
                <label key={value} className="flex items-center gap-2 text-foreground/80">
                  <input
                    type="radio"
                    name="modo"
                    checked={modo === value}
                    onChange={() => {
                      setModo(value)
                      setSuccess(false)
                    }}
                    className="accent-accent"
                  />
                  {label}
                </label>
              ))}
            </div>

            {modo === 'nueva' ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <TextField
                  label="Orden de servicio N°"
                  required
                  value={orden.orden_de_servicio}
                  onChange={(e) => setOrden({ ...orden, orden_de_servicio: e.target.value })}
                  placeholder="0092"
                />
                <TextField
                  label="Empresa"
                  required
                  value={orden.empresa}
                  onChange={(e) => setOrden({ ...orden, empresa: e.target.value })}
                />
              </div>
            ) : (
              <>
                <Select
                  label="Orden"
                  value={ordenElegida}
                  onChange={(e) => setOrdenElegida(e.target.value)}
                  disabled={ordenes === null}
                  className="max-w-md"
                >
                  <option value="" disabled>
                    {ordenes === null ? 'Cargando órdenes…' : 'Elegir orden'}
                  </option>
                  {ordenesDisponibles.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.orden_de_servicio} · {o.empresa}
                    </option>
                  ))}
                </Select>
                {ordenes !== null && ordenesDisponibles.length === 0 && (
                  <p className="text-sm text-foreground/60">
                    No hay órdenes a tu nombre. Solo podés agregar registros a las que cargaste vos (o a todas, si sos
                    admin).
                  </p>
                )}
              </>
            )}
          </div>
        </Card>

        <Card title={`Anexo 1 · Espesor de columnas (${espesores.length})`}>
          <Anexo1Section items={espesores} onChange={setEspesores} />
        </Card>

        <Card title={`Anexo 2 · Comprobación de ID (${tablerosId.length} tableros)`}>
          <Anexo2Section items={tablerosId} onChange={setTablerosId} />
        </Card>

        <Card title={`Anexo 3 · Medición de P.A.T. (${tablerosPat.length} tableros)`}>
          <Anexo3Section items={tablerosPat} onChange={setTablerosPat} />
        </Card>

        <div className="flex flex-col items-start gap-2">
          <Button
            variant="primary"
            disabled={!isValid || submitting}
            onClick={handleSubmit}
            icon={<Save className="h-4 w-4" />}
          >
            {submitting ? 'Guardando…' : modo === 'nueva' ? 'Guardar orden de servicio' : 'Agregar a la orden'}
          </Button>
          {!isValid && <p className="text-sm text-foreground/60">Falta completar: {missingFields.join(', ')}.</p>}
        </div>
      </main>
    </>
  )
}
