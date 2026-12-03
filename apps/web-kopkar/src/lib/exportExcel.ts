export interface ExcelColumn<T> {
  header: string;
  value: (row: T) => string | number;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Mengekspor array data menjadi file Microsoft Excel (.xls / SpreadsheetML XML)
 * tanpa library eksternal agar langsung terbuka rapi di Excel.
 */
export function exportToExcel<T>(
  filenameBase: string,
  sheetName: string,
  columns: ExcelColumn<T>[],
  rows: T[],
  footerNotes?: string[]
): void {
  const safeSheet = escapeXml(sheetName.slice(0, 31) || 'Data');
  const headerXml = `<Row>${columns
    .map(
      (col) =>
        `<Cell ss:StyleID="Header"><Data ss:Type="String">${escapeXml(col.header)}</Data></Cell>`
    )
    .join('')}</Row>`;

  const bodyXml = rows
    .map((row) => {
      const cells = columns
        .map((col) => {
          const raw = col.value(row);
          if (typeof raw === 'number' && Number.isFinite(raw)) {
            return `<Cell><Data ss:Type="Number">${raw}</Data></Cell>`;
          }
          return `<Cell><Data ss:Type="String">${escapeXml(String(raw ?? ''))}</Data></Cell>`;
        })
        .join('');
      return `<Row>${cells}</Row>`;
    })
    .join('');

  const footerXml =
    footerNotes && footerNotes.length > 0
      ? `<Row><Cell><Data ss:Type="String"></Data></Cell></Row>` +
        footerNotes
          .map(
            (note) =>
              `<Row><Cell ss:StyleID="Note"><Data ss:Type="String">${escapeXml(note)}</Data></Cell></Row>`
          )
          .join('')
      : '';

  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#165239" ss:Pattern="Solid"/></Style>
  <Style ss:ID="Note"><Font ss:Italic="1" ss:Color="#526058"/></Style>
 </Styles>
 <Worksheet ss:Name="${safeSheet}">
  <Table>${headerXml}${bodyXml}${footerXml}</Table>
 </Worksheet>
</Workbook>`;

  const blob = new Blob(['\uFEFF' + workbook], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filenameBase}_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
