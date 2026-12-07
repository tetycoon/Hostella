/**
 * Client-side export of what is on screen. For large or audited exports the
 * backend should provide /reports/{key}/export (see API contract).
 */
export interface ExportColumn<T> {
  key: string;
  label: string;
  value: (row: T) => string | number | null | undefined;
}

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const csvCell = (v: unknown) => {
  const s = v == null ? '' : String(v);
  // Neutralise spreadsheet formula injection.
  const safe = /^[=+\-@]/.test(s) ? `'${s}` : s;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function exportCsv<T>(rows: T[], columns: ExportColumn<T>[], filename: string) {
  const lines = [columns.map((c) => csvCell(c.label)).join(','), ...rows.map((r) => columns.map((c) => csvCell(c.value(r))).join(','))];
  download(new Blob(['\uFEFF' + lines.join('\n')], { type: 'text/csv;charset=utf-8' }), `${filename}.csv`);
}

const xmlEscape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** SpreadsheetML 2003 workbook — opens natively in Excel without extra libraries. */
export function exportExcel<T>(rows: T[], columns: ExportColumn<T>[], filename: string, sheetName = 'Report') {
  const cell = (v: unknown) =>
    typeof v === 'number'
      ? `<Cell><Data ss:Type="Number">${v}</Data></Cell>`
      : `<Cell><Data ss:Type="String">${xmlEscape(v == null ? '' : String(v))}</Data></Cell>`;
  const header = `<Row>${columns.map((c) => `<Cell ss:StyleID="h"><Data ss:Type="String">${xmlEscape(c.label)}</Data></Cell>`).join('')}</Row>`;
  const body = rows.map((r) => `<Row>${columns.map((c) => cell(c.value(r))).join('')}</Row>`).join('');
  const xml = `<?xml version="1.0"?><?mso-application progid="Excel.Sheet"?><Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet"><Styles><Style ss:ID="h"><Font ss:Bold="1"/></Style></Styles><Worksheet ss:Name="${xmlEscape(sheetName.slice(0, 31))}"><Table>${header}${body}</Table></Worksheet></Workbook>`;
  download(new Blob([xml], { type: 'application/vnd.ms-excel' }), `${filename}.xls`);
}

export function downloadBlob(blob: Blob, filename: string) {
  download(blob, filename);
}
