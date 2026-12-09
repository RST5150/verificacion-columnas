import * as XLSX from 'xlsx'
import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'
import type { ColumnDef, ConOrden } from '@/lib/anexos'

function toAoa<T>(columns: ColumnDef<T>[], rows: ConOrden<T>[]): string[][] {
  return [columns.map((c) => c.header), ...rows.map((row) => columns.map((c) => c.value(row)))]
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function exportToXlsx<T>(columns: ColumnDef<T>[], rows: ConOrden<T>[], filename: string, sheetName: string) {
  const sheet = XLSX.utils.aoa_to_sheet(toAoa(columns, rows))
  const workbook = XLSX.utils.book_new()
  XLSX.utils.book_append_sheet(workbook, sheet, sheetName.slice(0, 31))
  XLSX.writeFile(workbook, `${filename}.xlsx`)
}

export function exportToCsv<T>(columns: ColumnDef<T>[], rows: ConOrden<T>[], filename: string) {
  const csv = XLSX.utils.sheet_to_csv(XLSX.utils.aoa_to_sheet(toAoa(columns, rows)))
  downloadBlob(new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`)
}

export function exportToPdf<T>(columns: ColumnDef<T>[], rows: ConOrden<T>[], filename: string, title: string) {
  const [head, ...body] = toAoa(columns, rows)
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' })

  doc.setFontSize(14)
  doc.text(title, 14, 15)
  doc.setFontSize(9)
  doc.setTextColor(100)
  doc.text(`Programa de Mitigación del Riesgo Eléctrico · Generado el ${new Date().toLocaleDateString('es-AR')}`, 14, 21)

  autoTable(doc, {
    startY: 26,
    head: [head],
    body,
    styles: { fontSize: 7, cellPadding: 1.5, overflow: 'linebreak' },
    headStyles: { fillColor: [0, 120, 212], textColor: 255, fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [245, 244, 243] },
    margin: { left: 10, right: 10 },
  })

  doc.save(`${filename}.pdf`)
}
