'use client'

import { useState } from 'react'
import { Camera, Plus, Trash2 } from 'lucide-react'
import type { IdRowDraft, TableroIdDraft } from '@/types/forms'
import TextField from '@/components/ui/TextField'
import { evaluarId, ID_T_MAX_RAMPA_MS, ID_T_MAX_X1_MS, ID_T_MAX_X5_MS } from '@/lib/id'
import Button from '@/components/ui/Button'
import { comprimirFoto } from '@/lib/imagen'

interface Props {
  items: TableroIdDraft[]
  onChange: (items: TableroIdDraft[]) => void
}

const newIdRow = (n: number): IdRowDraft => ({
  clientId: crypto.randomUUID(),
  id_nro: `ID${n}`,
  detalle_id: '',
  i_diferencial_ma: '30',
  prueba1_x1_ms: '',
  prueba2_ma: '',
  prueba2_ms: '',
  prueba5_x5_ms: '',
  observaciones: '',
})

const tieneDatos = (r: IdRowDraft) =>
  [r.detalle_id, r.prueba1_x1_ms, r.prueba2_ma, r.prueba2_ms, r.prueba5_x5_ms, r.observaciones].some((v) => v.trim())

function Resultado({ row }: { row: IdRowDraft }) {
  const { resultado, fallas } = evaluarId(row)
  if (!resultado) return <span className="text-sm text-foreground/50">Faltan datos para decidir</span>
  return (
    <span
      title={fallas.join('\n')}
      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
        resultado === 'Pasó' ? 'bg-success-surface text-success' : 'bg-danger-surface text-danger'
      }`}
    >
      {resultado}
    </span>
  )
}

const emptyTablero = (): TableroIdDraft => ({
  clientId: crypto.randomUUID(),
  fecha: '',
  zona: '',
  tablero_nro: '',
  calle: '',
  altura: '',
  plaza_parque: '',
  foto: null,
  ids: [1, 2, 3, 4].map(newIdRow),
})

// Anexo 2: un tablero (fecha, zona, ubicación) con sus ID (ID1, ID2, ...).
export default function Anexo2Section({ items, onChange }: Props) {
  const [draft, setDraft] = useState(emptyTablero)
  const [error, setError] = useState<string | null>(null)
  const [procesandoFoto, setProcesandoFoto] = useState(false)

  const setField = (field: keyof TableroIdDraft, value: string) => setDraft({ ...draft, [field]: value })
  const setIdRow = (clientId: string, patch: Partial<IdRowDraft>) =>
    setDraft({ ...draft, ids: draft.ids.map((r) => (r.clientId === clientId ? { ...r, ...patch } : r)) })

  const handleFoto = async (file: File | undefined) => {
    if (!file) return
    setProcesandoFoto(true)
    setError(null)
    try {
      setDraft((d) => ({ ...d, foto: null }))
      const foto = await comprimirFoto(file)
      setDraft((d) => ({ ...d, foto }))
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setProcesandoFoto(false)
    }
  }

  const handleAdd = () => {
    if (!draft.fecha || !draft.tablero_nro.trim()) {
      setError('Completá al menos la fecha y el N° de tablero.')
      return
    }
    const ids = draft.ids.filter(tieneDatos)
    if (ids.length === 0) {
      setError('Cargá los datos de al menos un ID.')
      return
    }
    setError(null)
    if (procesandoFoto) {
      setError('Esperá a que termine de procesarse la foto.')
      return
    }
    onChange([...items, { ...draft, ids }])
    setDraft(emptyTablero())
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <TextField label="Fecha" type="date" value={draft.fecha} onChange={(e) => setField('fecha', e.target.value)} />
        <TextField label="Zona" value={draft.zona} onChange={(e) => setField('zona', e.target.value)} />
        <TextField label="Tablero N°" value={draft.tablero_nro} onChange={(e) => setField('tablero_nro', e.target.value)} />
        <TextField label="Calle" value={draft.calle} onChange={(e) => setField('calle', e.target.value)} />
        <TextField label="Altura" value={draft.altura} onChange={(e) => setField('altura', e.target.value)} />
        <TextField label="Plaza/Parque" value={draft.plaza_parque} onChange={(e) => setField('plaza_parque', e.target.value)} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <label className="inline-flex cursor-pointer items-center gap-2 rounded-fluent border border-border bg-surface px-4 py-2 text-sm font-semibold text-foreground hover:bg-surface-alt">
          <Camera className="h-4 w-4" />
          {draft.foto ? 'Cambiar foto del tablero' : 'Foto del tablero'}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              handleFoto(e.target.files?.[0])
              e.target.value = ''
            }}
          />
        </label>
        {procesandoFoto && <span className="text-sm text-foreground/60">Procesando…</span>}
        {draft.foto && (
          <span className="flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={draft.foto} alt="Foto del tablero" className="h-16 w-16 rounded-fluent border border-border object-cover" />
            <button
              type="button"
              aria-label="Quitar foto"
              onClick={() => setDraft({ ...draft, foto: null })}
              className="text-danger hover:opacity-70"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </span>
        )}
      </div>

      <p className="text-xs text-foreground/60">
        Enumerar los ID de frente al tablero, de izquierda a derecha y de arriba hacia abajo (ID1, ID2, ID3…). El
        resultado se calcula solo: X1 y rampa deben disparar en ≤ {ID_T_MAX_X1_MS} ms, X5 en ≤ {ID_T_MAX_X5_MS} ms, y la
        rampa debe disparar entre 0,5 y 1 vez la I diferencial.
      </p>

      <div className="flex flex-col gap-3">
        {draft.ids.map((r) => (
          <div key={r.clientId} className="flex flex-col gap-3 rounded-fluent border border-border p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <TextField label="ID" value={r.id_nro} onChange={(e) => setIdRow(r.clientId, { id_nro: e.target.value })} />
              <TextField
                label="Marca; Modelo; In"
                value={r.detalle_id}
                onChange={(e) => setIdRow(r.clientId, { detalle_id: e.target.value })}
                className="sm:col-span-2"
              />
              <TextField
                label="I diferencial (mA)"
                inputMode="numeric"
                value={r.i_diferencial_ma}
                onChange={(e) => setIdRow(r.clientId, { i_diferencial_ma: e.target.value })}
                placeholder="30 o 300"
              />
              <TextField
                label={`Prueba 1 (X1) · disparo (ms, máx. ${ID_T_MAX_X1_MS})`}
                value={r.prueba1_x1_ms}
                onChange={(e) => setIdRow(r.clientId, { prueba1_x1_ms: e.target.value })}
              />
              <TextField
                label="Prueba 2 (rampa) · disparo (mA)"
                value={r.prueba2_ma}
                onChange={(e) => setIdRow(r.clientId, { prueba2_ma: e.target.value })}
              />
              <TextField
                label={`Prueba 2 (rampa) · disparo (ms, máx. ${ID_T_MAX_RAMPA_MS})`}
                value={r.prueba2_ms}
                onChange={(e) => setIdRow(r.clientId, { prueba2_ms: e.target.value })}
              />
              <TextField
                label={`Prueba X5 · disparo (ms, máx. ${ID_T_MAX_X5_MS}, opcional)`}
                value={r.prueba5_x5_ms}
                onChange={(e) => setIdRow(r.clientId, { prueba5_x5_ms: e.target.value })}
              />
              <TextField
                label="Observaciones"
                value={r.observaciones}
                onChange={(e) => setIdRow(r.clientId, { observaciones: e.target.value })}
                className="sm:col-span-4"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="flex items-center gap-2 text-sm text-foreground/70">
                Pasó la prueba: <Resultado row={r} />
              </span>
              <button
                type="button"
                aria-label="Quitar ID"
                onClick={() => setDraft({ ...draft, ids: draft.ids.filter((x) => x.clientId !== r.clientId) })}
                className="text-danger hover:opacity-70"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
        <Button
          variant="secondary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setDraft({ ...draft, ids: [...draft.ids, newIdRow(draft.ids.length + 1)] })}
          className="self-start"
        >
          Agregar ID
        </Button>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}
      <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={handleAdd} className="self-start">
        Agregar tablero
      </Button>

      {items.length > 0 && (
        <ul className="divide-y divide-border rounded-fluent border border-border text-sm">
          {items.map((it) => (
            <li key={it.clientId} className="flex items-center justify-between gap-2 px-3 py-2">
              <span>
                Tablero {it.tablero_nro} · {it.calle} {it.altura} · {it.ids.length} ID{it.foto ? ' · con foto' : ''}
              </span>
              <button
                type="button"
                aria-label="Quitar tablero"
                onClick={() => onChange(items.filter((x) => x.clientId !== it.clientId))}
                className="text-danger hover:opacity-70"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
