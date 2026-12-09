'use client'

import { useState } from 'react'
import { Save } from 'lucide-react'
import { postToAppsScript } from '@/lib/sheets/write'
import { useRequireAuth } from '@/lib/auth'
import UserBar from '@/components/auth/UserBar'
import AppHeader from '@/components/layout/AppHeader'
import AuthState from '@/components/layout/AuthState'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import TextField from '@/components/ui/TextField'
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

  const missingFields = [
    orden.orden_de_servicio.trim() === '' && 'orden de servicio',
    orden.empresa.trim() === '' && 'empresa',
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
        action: 'create_orden',
        orden: { orden_de_servicio: orden.orden_de_servicio.trim(), empresa: orden.empresa.trim() },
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
          }))
        ),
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
      setError(`No se pudo guardar la orden de servicio: ${(err as Error).message}`)
      setSubmitting(false)
      return
    }

    setOrden(emptyOrden)
    setEspesores([])
    setTablerosId([])
    setTablerosPat([])
    setSuccess(true)
    setSubmitting(false)
  }

  if (authError || loading || !session) return <AuthState error={authError} />

  return (
    <>
      <AppHeader
        title="Nueva orden de servicio"
        backHref="/ordenes"
        backLabel="Ver registros cargados"
        actions={<UserBar email={session.user.email} profile={profile} />}
      />
      <main className="mx-auto max-w-5xl space-y-6 p-6">
        {success && (
          <p className="rounded-fluent border border-success bg-success-surface px-4 py-2 text-sm text-success">
            Orden guardada correctamente.
          </p>
        )}
        {error && (
          <p className="rounded-fluent border border-danger bg-danger-surface px-4 py-2 text-sm text-danger">
            {error}
          </p>
        )}

        <Card title="Orden de servicio">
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
            {submitting ? 'Guardando…' : 'Guardar orden de servicio'}
          </Button>
          {!isValid && <p className="text-sm text-foreground/60">Falta completar: {missingFields.join(', ')}.</p>}
        </div>
      </main>
    </>
  )
}
