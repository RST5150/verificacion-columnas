'use client'

import { useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import type { PatRowDraft, TableroPatDraft } from '@/types/forms'
import TextField from '@/components/ui/TextField'
import Button from '@/components/ui/Button'

interface Props {
  items: TableroPatDraft[]
  onChange: (items: TableroPatDraft[]) => void
}

const newRow = (): PatRowDraft => ({
  clientId: crypto.randomUUID(),
  columna_nro: '',
  medicion_ohm: '',
  medicion_final_ohm: '',
  fecha_medicion: '',
  observaciones: '',
})

const emptyTablero = (): TableroPatDraft => ({
  clientId: crypto.randomUUID(),
  tablero_nro: '',
  total_jabalinas: '',
  mediciones: [newRow()],
})

// Anexo 3: un tablero con la medición de P.A.T. de cada columna y el total
// de jabalinas colocadas.
export default function Anexo3Section({ items, onChange }: Props) {
  const [draft, setDraft] = useState(emptyTablero)
  const [error, setError] = useState<string | null>(null)

  const setRow = (clientId: string, patch: Partial<PatRowDraft>) =>
    setDraft({ ...draft, mediciones: draft.mediciones.map((r) => (r.clientId === clientId ? { ...r, ...patch } : r)) })

  const handleAdd = () => {
    if (!draft.tablero_nro.trim()) {
      setError('Completá el N° de tablero.')
      return
    }
    const mediciones = draft.mediciones.filter((r) => r.columna_nro.trim())
    if (mediciones.length === 0) {
      setError('Cargá al menos una medición con su N° de columna.')
      return
    }
    setError(null)
    onChange([...items, { ...draft, mediciones }])
    setDraft(emptyTablero())
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Tablero N° (ubicación)" value={draft.tablero_nro} onChange={(e) => setDraft({ ...draft, tablero_nro: e.target.value })} />
        <TextField
          label="Total de jabalinas colocadas"
          inputMode="numeric"
          value={draft.total_jabalinas}
          onChange={(e) => setDraft({ ...draft, total_jabalinas: e.target.value })}
        />
      </div>

      <div className="flex flex-col gap-3">
        {draft.mediciones.map((r) => (
          <div key={r.clientId} className="grid grid-cols-1 items-end gap-3 rounded-fluent border border-border p-3 sm:grid-cols-6">
            <TextField label="Columna N°" value={r.columna_nro} onChange={(e) => setRow(r.clientId, { columna_nro: e.target.value })} />
            <TextField label="Medición (Ω)" inputMode="decimal" value={r.medicion_ohm} onChange={(e) => setRow(r.clientId, { medicion_ohm: e.target.value })} />
            <TextField label="Medición final (Ω)" inputMode="decimal" value={r.medicion_final_ohm} onChange={(e) => setRow(r.clientId, { medicion_final_ohm: e.target.value })} />
            <TextField label="Fecha de medición" type="date" value={r.fecha_medicion} onChange={(e) => setRow(r.clientId, { fecha_medicion: e.target.value })} />
            <TextField label="Observaciones" value={r.observaciones} onChange={(e) => setRow(r.clientId, { observaciones: e.target.value })} />
            <button
              type="button"
              aria-label="Quitar medición"
              onClick={() => setDraft({ ...draft, mediciones: draft.mediciones.filter((x) => x.clientId !== r.clientId) })}
              className="justify-self-end pb-2 text-danger hover:opacity-70"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ))}
        <Button
          variant="secondary"
          icon={<Plus className="h-4 w-4" />}
          onClick={() => setDraft({ ...draft, mediciones: [...draft.mediciones, newRow()] })}
          className="self-start"
        >
          Agregar medición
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
                Tablero {it.tablero_nro} · {it.mediciones.length} columnas · {it.total_jabalinas || '0'} jabalinas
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
