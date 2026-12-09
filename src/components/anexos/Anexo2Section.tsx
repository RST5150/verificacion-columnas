'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { IdRowDraft, TableroIdDraft } from '@/types/forms'
import TextField from '@/components/ui/TextField'
import ToggleSwitch from '@/components/ui/ToggleSwitch'
import Button from '@/components/ui/Button'

interface Props {
  items: TableroIdDraft[]
  onChange: (items: TableroIdDraft[]) => void
}

const newIdRow = (n: number): IdRowDraft => ({
  clientId: crypto.randomUUID(),
  id_nro: `ID${n}`,
  detalle_id: '',
  prueba1_x1_ms: '',
  prueba2_autorampa: '',
  paso_prueba: null,
  observaciones: '',
})

const emptyTablero = (): TableroIdDraft => ({
  clientId: crypto.randomUUID(),
  fecha: '',
  zona: '',
  tablero_nro: '',
  calle: '',
  altura: '',
  plaza_parque: '',
  ids: [1, 2, 3, 4].map(newIdRow),
})

// Anexo 2: un tablero (fecha, zona, ubicación) con sus ID (ID1, ID2, ...).
export default function Anexo2Section({ items, onChange }: Props) {
  const [draft, setDraft] = useState(emptyTablero)
  const [error, setError] = useState<string | null>(null)

  const setField = (field: keyof TableroIdDraft, value: string) => setDraft({ ...draft, [field]: value })
  const setIdRow = (clientId: string, patch: Partial<IdRowDraft>) =>
    setDraft({ ...draft, ids: draft.ids.map((r) => (r.clientId === clientId ? { ...r, ...patch } : r)) })

  const handleAdd = () => {
    if (!draft.fecha || !draft.tablero_nro.trim()) {
      setError('Completá al menos la fecha y el N° de tablero.')
      return
    }
    const ids = draft.ids.filter((r) => r.detalle_id.trim() || r.prueba1_x1_ms.trim() || r.prueba2_autorampa.trim() || r.paso_prueba !== null || r.observaciones.trim())
    if (ids.length === 0) {
      setError('Cargá los datos de al menos un ID.')
      return
    }
    setError(null)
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

      <p className="text-xs text-foreground/60">
        Enumerar los ID de frente al tablero, de izquierda a derecha y de arriba hacia abajo (ID1, ID2, ID3…).
      </p>

      <div className="flex flex-col gap-3">
        {draft.ids.map((r) => (
          <div key={r.clientId} className="flex flex-col gap-3 rounded-fluent border border-border p-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <TextField label="ID" value={r.id_nro} onChange={(e) => setIdRow(r.clientId, { id_nro: e.target.value })} />
              <TextField
                label="Marca; Modelo; In; I diferencial"
                value={r.detalle_id}
                onChange={(e) => setIdRow(r.clientId, { detalle_id: e.target.value })}
                className="sm:col-span-3"
              />
              <TextField
                label="Prueba 1 (X1) · disparo (ms)"
                value={r.prueba1_x1_ms}
                onChange={(e) => setIdRow(r.clientId, { prueba1_x1_ms: e.target.value })}
              />
              <TextField
                label="Prueba 2 (auto rampa) · disparo (mA; ms)"
                value={r.prueba2_autorampa}
                onChange={(e) => setIdRow(r.clientId, { prueba2_autorampa: e.target.value })}
              />
              <TextField
                label="Observaciones"
                value={r.observaciones}
                onChange={(e) => setIdRow(r.clientId, { observaciones: e.target.value })}
                className="sm:col-span-2"
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <ToggleSwitch label="Pasó la prueba" value={r.paso_prueba} onChange={(v) => setIdRow(r.clientId, { paso_prueba: v })} />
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
                Tablero {it.tablero_nro} · {it.calle} {it.altura} · {it.ids.length} ID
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
