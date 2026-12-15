'use client'

import { useMemo, useState } from 'react'
import { Plus, Trash2 } from 'lucide-react'
import { emptyLecturas, POSICIONES, type EspesorDraft } from '@/types/forms'
import { calcularEspesor, ESPESOR_NOMINAL, fmtMm, fmtPct, type Calificacion } from '@/lib/espesor'
import TextField from '@/components/ui/TextField'
import Button from '@/components/ui/Button'

interface Props {
  items: EspesorDraft[]
  onChange: (items: EspesorDraft[]) => void
}

const CELDA: Record<Calificacion, string> = {
  Aceptado: 'bg-success-surface text-success',
  Observado: 'bg-warning-surface text-foreground',
  Rechazado: 'bg-danger-surface text-danger',
}

function Badge({ value }: { value: Calificacion | null }) {
  if (!value) return <span className="text-foreground/40">-</span>
  return <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${CELDA[value]}`}>{value}</span>
}

// Anexo 1: por tablero se miden varias columnas. Cada una tiene una matriz
// 4x4: filas = series (alturas, la 1 es la más alta y la referencia) y
// columnas = posiciones. Los resultados se calculan en vivo.
export default function Anexo1Section({ items, onChange }: Props) {
  // El tablero persiste entre altas: las columnas de un mismo tablero se
  // cargan seguidas.
  const [tablero, setTablero] = useState('')
  const [columna, setColumna] = useState('')
  const [lecturas, setLecturas] = useState(emptyLecturas)
  const [error, setError] = useState<string | null>(null)

  const resultado = useMemo(() => calcularEspesor(lecturas), [lecturas])

  const setCell = (fila: number, pos: number, value: string) =>
    setLecturas((prev) => prev.map((r, i) => (i === fila ? r.map((c, j) => (j === pos ? value : c)) : r)))

  const handleAdd = () => {
    if (!tablero.trim() || !columna.trim()) {
      setError('Completá el N° de tablero y el N° de columna.')
      return
    }
    setError(null)
    onChange([
      ...items,
      { clientId: crypto.randomUUID(), tablero_nro: tablero.trim(), columna_nro: columna.trim(), lecturas },
    ])
    setColumna('')
    setLecturas(emptyLecturas())
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <TextField label="Tablero N°" value={tablero} onChange={(e) => setTablero(e.target.value)} />
        <TextField label="Columna N°" value={columna} onChange={(e) => setColumna(e.target.value)} />
      </div>

      <p className="text-xs text-foreground/60">
        Espesores en mm. Cada serie es una altura (la 1 es la más alta) y cada posición es el mismo punto en las 4
        alturas. La pérdida se calcula respecto del espesor nominal En = {fmtMm(ESPESOR_NOMINAL, 1)} mm.
      </p>

      <div className="overflow-x-auto">
        <table className="text-sm">
          <thead>
            <tr className="text-left text-foreground/70">
              <th className="px-2 py-1 font-semibold">Serie</th>
              {Array.from({ length: POSICIONES }, (_, p) => (
                <th key={p} className="px-2 py-1 font-semibold">
                  Pos. {p + 1}
                </th>
              ))}
              <th className="px-2 py-1 font-semibold">Mín.</th>
              <th className="px-2 py-1 font-semibold">Prom.</th>
              <th className="px-2 py-1 font-semibold">Pérdida máx.</th>
              <th className="px-2 py-1 font-semibold">Calificación</th>
            </tr>
          </thead>
          <tbody>
            {lecturas.map((fila, f) => {
              const r = resultado.filas[f]
              return (
                <tr key={f}>
                  <td className="px-2 py-1 text-foreground/70">{f + 1}</td>
                  {fila.map((valor, p) => (
                    <td key={p} className="px-1 py-1">
                      <input
                        inputMode="decimal"
                        aria-label={`Serie ${f + 1} posición ${p + 1}`}
                        value={valor}
                        onChange={(e) => setCell(f, p, e.target.value)}
                        className={`w-20 rounded-fluent border border-border px-2 py-1 text-sm outline-none focus:border-accent focus:ring-1 focus:ring-accent ${
                          r.celdas[p] ? CELDA[r.celdas[p]!] : 'bg-surface'
                        }`}
                      />
                    </td>
                  ))}
                  <td className="px-2 py-1">{fmtMm(r.min, 1)}</td>
                  <td className="px-2 py-1">{fmtMm(r.prom)}</td>
                  <td className="px-2 py-1">{fmtPct(r.perdidaMax)}</td>
                  <td className="px-2 py-1">
                    <Badge value={r.calificacion} />
                  </td>
                </tr>
              )
            })}
            <tr className="border-t border-border text-foreground/70">
              <td className="px-2 py-1 font-semibold">Prom. pos.</td>
              {resultado.promColumnas.map((v, p) => (
                <td key={p} className="px-3 py-1">
                  {fmtMm(v)}
                </td>
              ))}
              <td colSpan={2} className="px-2 py-1 text-right font-semibold">
                Columna:
              </td>
              <td colSpan={2} className="px-2 py-1">
                <Badge value={resultado.calificacion} />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {error && <p className="text-sm text-danger">{error}</p>}
      <Button variant="primary" icon={<Plus className="h-4 w-4" />} onClick={handleAdd} className="self-start">
        Agregar columna
      </Button>

      {items.length > 0 && (
        <ul className="divide-y divide-border rounded-fluent border border-border text-sm">
          {items.map((it) => (
            <li key={it.clientId} className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="flex items-center gap-2">
                Tablero {it.tablero_nro} · Columna {it.columna_nro}
                <Badge value={calcularEspesor(it.lecturas).calificacion} />
              </span>
              <button
                type="button"
                aria-label="Quitar columna"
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
