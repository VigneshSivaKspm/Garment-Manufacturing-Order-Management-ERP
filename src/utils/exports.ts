import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import ExcelJS from 'exceljs'
import { BRAND } from '@/config/brand'
import { formatDateTime } from './format'

export interface ExportColumn {
  header: string
  key: string
  align?: 'left' | 'right' | 'center'
}

export function exportToCSV(filename: string, columns: ExportColumn[], rows: Record<string, unknown>[]): void {
  const escape = (val: unknown) => {
    const s = val == null ? '' : String(val)
    return s.includes(',') || s.includes('"') || s.includes('\n') ? `"${s.replace(/"/g, '""')}"` : s
  }
  const headerLine = columns.map((c) => escape(c.header)).join(',')
  const bodyLines = rows.map((r) => columns.map((c) => escape(r[c.key])).join(','))
  const csv = [headerLine, ...bodyLines].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export async function exportToExcel(
  filename: string,
  title: string,
  columns: ExportColumn[],
  rows: Record<string, unknown>[],
): Promise<void> {
  const wb = new ExcelJS.Workbook()
  wb.creator = BRAND.company
  wb.created = new Date()
  const ws = wb.addWorksheet(title.slice(0, 31) || 'Report')

  ws.mergeCells(1, 1, 1, Math.max(1, columns.length))
  const titleCell = ws.getCell('A1')
  titleCell.value = `${BRAND.fullName} — ${title}`
  titleCell.font = { size: 13, bold: true, color: { argb: 'FF253B67' } }

  ws.mergeCells(2, 1, 2, Math.max(1, columns.length))
  const subCell = ws.getCell('A2')
  subCell.value = `${BRAND.demoNotice} | Exported: ${formatDateTime(new Date())} | Powered by ${BRAND.company}`
  subCell.font = { size: 9, italic: true, color: { argb: 'FF566170' } }

  ws.addRow([])
  const headerRow = ws.addRow(columns.map((c) => c.header))
  headerRow.eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF253B67' } }
    cell.alignment = { vertical: 'middle', horizontal: 'left' }
  })

  for (const r of rows) {
    ws.addRow(columns.map((c) => (r[c.key] == null ? '' : r[c.key])))
  }

  columns.forEach((c, idx) => {
    const col = ws.getColumn(idx + 1)
    col.width = Math.max(14, Math.min(38, c.header.length + 8))
  })

  const buffer = await wb.xlsx.writeBuffer()
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`
  a.click()
  URL.revokeObjectURL(url)
}

async function loadLogoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(BRAND.logoLocal)
    if (!res.ok) return null
    const blob = await res.blob()
    return await new Promise<string>((resolve) => {
      const reader = new FileReader()
      reader.onloadend = () => resolve(String(reader.result))
      reader.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

export async function exportToPDF(params: {
  filename: string
  title: string
  subtitle?: string
  columns: ExportColumn[]
  rows: Record<string, unknown>[]
  meta?: Array<{ label: string; value: string }>
}): Promise<void> {
  const doc = new jsPDF({
    orientation: params.columns.length > 6 ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  })
  const pageWidth = doc.internal.pageSize.getWidth()
  const pageHeight = doc.internal.pageSize.getHeight()

  const logo = await loadLogoDataUrl()
  if (logo) {
    try {
      doc.addImage(logo, 'PNG', 36, 22, 34, 34)
    } catch {
      // Ignore image decode errors in headless environments
    }
  }

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(14)
  doc.setTextColor('#253B67')
  doc.text(BRAND.shortName, logo ? 78 : 36, 36)

  doc.setFont('helvetica', 'normal')
  doc.setFontSize(9)
  doc.setTextColor('#566170')
  doc.text(BRAND.tagline, logo ? 78 : 36, 49)

  doc.setFont('helvetica', 'bold')
  doc.setFontSize(13)
  doc.setTextColor('#232B36')
  doc.text(params.title, pageWidth - 36, 36, { align: 'right' })

  if (params.subtitle) {
    doc.setFont('helvetica', 'normal')
    doc.setFontSize(9)
    doc.setTextColor('#566170')
    doc.text(params.subtitle, pageWidth - 36, 49, { align: 'right' })
  }

  doc.setDrawColor('#DFE3E7')
  doc.line(36, 64, pageWidth - 36, 64)

  let startY = 78
  if (params.meta && params.meta.length > 0) {
    doc.setFontSize(8.5)
    let x = 36
    for (const m of params.meta) {
      doc.setFont('helvetica', 'bold')
      doc.setTextColor('#566170')
      doc.text(`${m.label}: `, x, startY)
      const labelW = doc.getTextWidth(`${m.label}: `)
      doc.setFont('helvetica', 'normal')
      doc.setTextColor('#232B36')
      doc.text(m.value, x + labelW, startY)
      x += labelW + doc.getTextWidth(m.value) + 22
      if (x > pageWidth - 140) {
        x = 36
        startY += 14
      }
    }
    startY += 16
  }

  autoTable(doc, {
    startY,
    head: [params.columns.map((c) => c.header)],
    body: params.rows.map((r) => params.columns.map((c) => (r[c.key] == null ? '—' : String(r[c.key])))),
    styles: { fontSize: 8, cellPadding: 5, textColor: '#232B36', lineColor: '#DFE3E7', lineWidth: 0.5 },
    headStyles: { fillColor: '#253B67', textColor: '#FFFFFF', fontStyle: 'bold' },
    alternateRowStyles: { fillColor: '#F5F5F2' },
    margin: { left: 36, right: 36, bottom: 48 },
    didDrawPage: (data) => {
      doc.setFontSize(7.5)
      doc.setTextColor('#697582')
      doc.text(
        `Portfolio demonstration document — local fictional data. Powered by ${BRAND.company} (${BRAND.website})`,
        36,
        pageHeight - 20,
      )
      doc.text(`Page ${data.pageNumber}`, pageWidth - 36, pageHeight - 20, { align: 'right' })
    },
  })

  doc.save(params.filename.endsWith('.pdf') ? params.filename : `${params.filename}.pdf`)
}
