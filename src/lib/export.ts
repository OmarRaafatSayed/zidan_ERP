/**
 * export.ts -- Zero-dependency export utilities
 *
 * PDF  -> window.print() with a dedicated print stylesheet injected at runtime.
 *         The caller passes an HTML string; we open a hidden iframe, inject it,
 *         and trigger print -- no popup blocker, no new tab.
 *
 * CSV  -> RFC-4180 compliant CSV with UTF-8 BOM so Arabic shows correctly in Excel.
 *         Cells are quoted and internal quotes are escaped.
 */

// -----------------------------------------------------------------
// CSV
// -----------------------------------------------------------------

type CsvRow = (string | number | null | undefined)[]

function csvCell(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return '""'
  const s = String(v)
  return '"' + s.replace(/"/g, '""') + '"'
}

export interface CsvSheet {
  name: string
  headers: string[]
  rows: CsvRow[]
}

export function downloadCSV(sheets: CsvSheet[], filename: string): void {
  const BOM   = '\uFEFF'
  const lines: string[] = []

  sheets.forEach((sheet, i) => {
    if (i > 0) lines.push('', '')
    if (sheets.length > 1) lines.push(`"${sheet.name}"`)
    lines.push(sheet.headers.map(csvCell).join(','))
    sheet.rows.forEach(row => lines.push(row.map(csvCell).join(',')))
  })

  const csv  = BOM + lines.join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  triggerDownload(blob, `${filename}.csv`)
}

// -----------------------------------------------------------------
// PDF via print
// -----------------------------------------------------------------

export interface PdfOptions {
  title: string
  subtitle?: string
  body: string
  dir?: 'rtl' | 'ltr'
}

/*
  Brand palette for print:
    Lime   #AFFE3D  -- accent backgrounds (use sparingly -- dark text on top)
    Emerald #2A8754 -- section headers, table head, amounts, totals
    Sand   #C2BDAC  -- subtle borders, alternate rows
    Black  #0A0D09  -- body text
    White  #FFFFFF  -- page background, text on dark fills
*/
const PRINT_CSS = `
  @page { size: A4; margin: 18mm 14mm; }
  * { box-sizing: border-box; margin: 0; padding: 0; }

  body {
    font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
    font-size: 11pt;
    color: #0A0D09;
    background: #ffffff;
    direction: rtl;
  }

  /* ---- Header ---- */
  .pdf-header {
    border-bottom: 3pt solid #AFFE3D;
    padding-bottom: 10pt;
    margin-bottom: 18pt;
    display: flex;
    justify-content: space-between;
    align-items: flex-end;
  }

  .pdf-header-left h1 {
    font-size: 20pt;
    font-weight: 900;
    color: #0A0D09;
    letter-spacing: -0.02em;
  }

  .pdf-header-left p {
    font-size: 9pt;
    color: #555;
    margin-top: 3pt;
  }

  .pdf-header-brand {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 2pt;
  }

  .pdf-header-brand .brand-box {
    background: #AFFE3D;
    color: #0A0D09;
    font-weight: 900;
    font-size: 11pt;
    padding: 4pt 10pt;
    border-radius: 5pt;
    letter-spacing: 0.02em;
  }

  .pdf-header-brand .brand-sub {
    font-size: 7.5pt;
    color: #2A8754;
    font-weight: 700;
  }

  /* ---- Section ---- */
  .pdf-section {
    margin-bottom: 18pt;
  }

  .pdf-section-title {
    font-size: 9.5pt;
    font-weight: 800;
    text-transform: uppercase;
    letter-spacing: 0.07em;
    color: #2A8754;
    border-bottom: 1.5pt solid #AFFE3D;
    padding-bottom: 3pt;
    margin-bottom: 9pt;
  }

  /* ---- KPI grid ---- */
  .kpi-grid {
    display: grid;
    grid-template-columns: repeat(4, 1fr);
    gap: 8pt;
    margin-bottom: 10pt;
  }

  .kpi-card {
    border: 1pt solid #C2BDAC;
    border-radius: 6pt;
    padding: 8pt 10pt;
    background: #f9f8f5;
  }

  .kpi-label {
    font-size: 7.5pt;
    color: #666;
    margin-bottom: 3pt;
  }

  .kpi-value {
    font-size: 14pt;
    font-weight: 900;
    color: #2A8754;
    font-variant-numeric: tabular-nums;
  }

  .kpi-sub {
    font-size: 7pt;
    color: #888;
    margin-top: 2pt;
  }

  /* ---- Tables ---- */
  table {
    width: 100%;
    border-collapse: collapse;
    font-size: 9.5pt;
    margin-top: 4pt;
  }

  thead tr {
    background-color: #2A8754;
    color: #ffffff;
  }

  thead th {
    padding: 6pt 8pt;
    font-weight: 700;
    text-align: right;
    white-space: nowrap;
  }

  tbody tr:nth-child(even) {
    background-color: #f5f4f0;
  }

  tbody td {
    padding: 5pt 8pt;
    border-bottom: 0.5pt solid #C2BDAC;
    text-align: right;
    font-variant-numeric: tabular-nums;
  }

  .amount {
    font-weight: 700;
    color: #2A8754;
  }

  .total-row td {
    font-weight: 900;
    background-color: #0A0D09 !important;
    color: #AFFE3D !important;
  }

  .profit-positive { color: #2A8754; font-weight: 900; }
  .profit-negative { color: #c0392b; font-weight: 900; }

  /* ---- Formula strip ---- */
  .formula-box {
    border: 2pt solid #AFFE3D;
    border-radius: 6pt;
    padding: 9pt 12pt;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: 8pt;
    background: #f9f9e8;
  }

  .formula-box .label {
    font-size: 10pt;
    font-weight: 700;
    color: #0A0D09;
  }

  .formula-box .value {
    font-size: 14pt;
    font-weight: 900;
    color: #2A8754;
    font-variant-numeric: tabular-nums;
  }

  /* ---- Footer ---- */
  .footer-line {
    margin-top: 22pt;
    padding-top: 7pt;
    border-top: 1.5pt solid #AFFE3D;
    font-size: 7.5pt;
    color: #888;
    display: flex;
    justify-content: space-between;
    align-items: center;
  }

  .footer-line .footer-brand {
    font-weight: 800;
    color: #2A8754;
    font-size: 8pt;
  }
`

export function printPDF(opts: PdfOptions): void {
  const dir  = opts.dir ?? 'rtl'
  const html = `<!DOCTYPE html>
<html lang="ar" dir="${dir}">
<head>
  <meta charset="UTF-8" />
  <title>${opts.title}</title>
  <style>${PRINT_CSS}</style>
</head>
<body>
  <div class="pdf-header">
    <div class="pdf-header-left">
      <h1>${opts.title}</h1>
      ${opts.subtitle ? `<p>${opts.subtitle}</p>` : ''}
    </div>
    <div class="pdf-header-brand">
      <span class="brand-box">ERP-MDA</span>
      <span class="brand-sub">madi-ERP -- ÙØ¸Ø§Ùâ¦ Ø§ÙØ§Ø¯Ø§Ø±Ø© Ø§ÙÙâ¦ØªÙØ§Ùâ¦Ù</span>
    </div>
  </div>
  ${opts.body}
  <div class="footer-line">
    <span class="footer-brand">ERP-MDA</span>
    <span>${new Date().toLocaleDateString('ar-EG')}</span>
  </div>
</body>
</html>`

  const iframe = document.createElement('iframe')
  iframe.style.cssText = 'position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:none;'
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument!
  doc.open()
  doc.write(html)
  doc.close()

  setTimeout(() => {
    iframe.contentWindow!.focus()
    iframe.contentWindow!.print()
    setTimeout(() => document.body.removeChild(iframe), 2000)
  }, 350)
}

// -----------------------------------------------------------------
// Shared helpers
// -----------------------------------------------------------------

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob)
  const a   = document.createElement('a')
  a.href     = url
  a.download = filename
  a.style.display = 'none'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

export function fmt(n: number): string {
  return n.toLocaleString('ar-EG')
}

export function fmtDate(d: string | Date): string {
  return new Date(d).toLocaleDateString('ar-EG')
}
