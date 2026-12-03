import type { StoStockItem } from '../data/stoData';
import {
  buildDefaultEntryFromItem,
  computeDailyRowMetrics,
  computeDailySheetSummary,
  type StoDailySheet,
} from '../data/stoDailyData';
import { computeStoRowMetrics } from '../components/StoLaporanMutasiTable';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function cellStr(val: string, styleId?: string): string {
  const style = styleId ? ` ss:StyleID="${styleId}"` : '';
  return `<Cell${style}><Data ss:Type="String">${escapeXml(val)}</Data></Cell>`;
}

function cellNum(val: number, styleId?: string): string {
  const safe = Number.isFinite(val) ? val : 0;
  const style = styleId ? ` ss:StyleID="${styleId}"` : '';
  return `<Cell${style}><Data ss:Type="Number">${safe}</Data></Cell>`;
}

function buildLaporanWorksheet(
  items: StoStockItem[],
  collectedCash: number,
  aktualBuku: number
): string {
  const totals = items.reduce(
    (acc, it) => {
      const m = computeStoRowMetrics(it);
      acc.stokAwal += m.stokAwal;
      acc.qtyIn += m.qtyIn;
      acc.qtyOut += m.qtyOut;
      acc.stokAkhir += m.stokAkhir;
      acc.crosscek += m.crosscekRumus;
      acc.penjualan += m.penjualan;
      acc.laba += m.laba;
      acc.nonKonsinyasi += it.sourceType === 'TOKO_FISIK' ? m.stokAkhir * it.hpp : 0;
      return acc;
    },
    {
      stokAwal: 0,
      qtyIn: 0,
      qtyOut: 0,
      stokAkhir: 0,
      crosscek: 0,
      penjualan: 0,
      laba: 0,
      nonKonsinyasi: 0,
    }
  );

  const selisih = collectedCash - aktualBuku;
  const keuntunganBersih = totals.laba + selisih;
  const avgPct =
    totals.penjualan > 0 ? `${Math.round((totals.laba / totals.penjualan) * 100)}%` : '0%';

  const summaryRows = [
    `<Row>${cellStr('SELISIH', 'SubHeader')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(selisih, 'BoldNum')}${cellStr('')}${cellStr('TOTAL KEUNTUNGAN BERSIH', 'SubHeader')}${cellStr('')}${cellStr('')}${cellNum(keuntunganBersih, 'BoldNum')}</Row>`,
    `<Row>${cellStr('AKTUAL BUKU', 'SubHeader')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(aktualBuku, 'BoldNum')}</Row>`,
    `<Row>${cellStr('TOTAL UANG TERKUMPUL', 'SubHeader')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(collectedCash, 'BoldNum')}${cellStr('')}${cellStr('TOTAL KEUNTUNGAN', 'SubHeader')}${cellStr('')}${cellStr('')}${cellNum(totals.laba, 'BoldNum')}</Row>`,
    `<Row>${cellStr('TOTAL', 'SubHeader')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(totals.stokAwal, 'BoldNum')}${cellNum(totals.qtyIn, 'BoldNum')}${cellNum(totals.qtyOut, 'BoldNum')}${cellNum(totals.stokAkhir, 'BoldNum')}${cellNum(totals.crosscek, 'BoldNum')}${cellNum(totals.penjualan, 'BoldNum')}${cellNum(totals.laba, 'BoldNum')}${cellStr(avgPct, 'SubHeader')}${cellStr('Non Konsinyasi', 'SubHeader')}</Row>`,
  ].join('');

  const headers = [
    'No',
    'Kode barang',
    'nama barang',
    'Jenis Makanan',
    'SATUAN',
    'Qty (pcs)',
    'harga/pcs',
    'harga beli',
    'STOK AWAL',
    'IN',
    'OUT',
    'STOK AKHIR',
    'STOK AKHIR (crosscek rumus)',
    'Penjualan',
    'LABA',
    '%',
    'Non Konsinyasi',
  ];
  const headerRow = `<Row>${headers.map((h) => cellStr(h, 'Header')).join('')}</Row>`;

  const bodyRows = items
    .map((it, idx) => {
      const m = computeStoRowMetrics(it);
      const nonKons = it.sourceType === 'TOKO_FISIK' ? m.stokAkhir * it.hpp : 0;
      return `<Row>${[
        cellNum(idx + 1),
        cellStr(it.supplierName),
        cellStr(it.productName),
        cellStr(it.productType),
        cellStr(m.satuan),
        cellNum(1),
        cellNum(it.sellingPrice),
        cellNum(it.hpp),
        cellNum(m.stokAwal),
        cellNum(m.qtyIn),
        cellNum(m.qtyOut),
        cellNum(m.stokAkhir),
        cellNum(m.crosscekRumus),
        cellNum(m.penjualan),
        cellNum(m.laba),
        cellStr(`${m.marginPct}%`),
        cellNum(nonKons),
      ].join('')}</Row>`;
    })
    .join('');

  return `<Worksheet ss:Name="Laporan"><Table>${summaryRows}${headerRow}${bodyRows}</Table></Worksheet>`;
}

function buildDailyWorksheet(items: StoStockItem[], sheet: StoDailySheet): string {
  const s = computeDailySheetSummary(items, sheet);
  const sheetName = escapeXml(String(sheet.dayNumber).slice(0, 31));

  const topRows = [
    `<Row>${cellStr('NAMA PIC', 'SubHeader')}${cellStr(sheet.picName)}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('Minus', 'SubHeader')}${cellNum(s.minusKas, 'BoldNum')}</Row>`,
    `<Row>${cellStr('KEUNTUNGAN BERSIH', 'SubHeader')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(s.keuntunganBersih, 'BoldNum')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(s.totalLabaA + s.selisihA, 'BoldNum')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(s.totalLabaB + s.selisihB, 'BoldNum')}${cellStr('')}${cellStr('')}${cellStr('Laba Bersih', 'SubHeader')}${cellNum(s.keuntunganBersih, 'BoldNum')}</Row>`,
    `<Row>${cellStr('SELISIH', 'SubHeader')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(s.selisih, 'BoldNum')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(s.selisihA, 'BoldNum')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(s.selisihB, 'BoldNum')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('Modal', 'SubHeader')}${cellNum(s.modal, 'BoldNum')}</Row>`,
    `<Row>${cellStr('AKTUAL BUKU', 'SubHeader')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(s.aktualBuku, 'BoldNum')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(sheet.aktualBukuA, 'BoldNum')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(sheet.aktualBukuB, 'BoldNum')}</Row>`,
    `<Row>${cellStr('TOTAL UANG TERKUMPUL', 'SubHeader')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellStr('')}${cellNum(s.totalUangTerkumpul, 'BoldNum')}${cellStr('')}${cellNum(s.totalInA, 'BoldNum')}${cellNum(s.totalStockA, 'BoldNum')}${cellNum(s.totalOutA, 'BoldNum')}${cellNum(s.totalPenjualanA, 'BoldNum')}${cellNum(s.totalLabaA, 'BoldNum')}${cellNum(s.totalInB, 'BoldNum')}${cellNum(s.totalStockB, 'BoldNum')}${cellNum(s.totalOutB, 'BoldNum')}${cellNum(s.totalPenjualanB, 'BoldNum')}${cellNum(s.totalLabaB, 'BoldNum')}${cellNum(s.totalIn, 'BoldNum')}${cellNum(s.totalOut, 'BoldNum')}${cellNum(s.totalUangTerkumpul, 'BoldNum')}${cellNum(s.totalLaba, 'BoldNum')}</Row>`,
  ].join('');

  const groupHeader = `<Row>${[
    cellStr('No', 'Header'),
    cellStr('Kode barang', 'Header'),
    cellStr('nama barang', 'Header'),
    cellStr('Jenis Makanan', 'Header'),
    cellStr('SATUAN', 'Header'),
    cellStr('Qty/Satuan (pcs)', 'Header'),
    cellStr('harga/pcs', 'Header'),
    cellStr('harga beli', 'Header'),
    cellStr('STOK AWAL Bulan', 'Header'),
    cellStr('Shift A - In', 'Header'),
    cellStr('Shift A - Stock', 'Header'),
    cellStr('Shift A - Out', 'Header'),
    cellStr('Shift A - Penjualan', 'Header'),
    cellStr('Shift A - LABA', 'Header'),
    cellStr('Shift B - In', 'Header'),
    cellStr('Shift B - Stock', 'Header'),
    cellStr('Shift B - Out', 'Header'),
    cellStr('Shift B - Penjualan', 'Header'),
    cellStr('Shift B - LABA', 'Header'),
    cellStr('Total In (Harian)', 'Header'),
    cellStr('Total Out (Harian)', 'Header'),
    cellStr('Total Penjualan (Harian)', 'Header'),
    cellStr('Total Laba (Harian)', 'Header'),
    cellStr('Persentase (Harian)', 'Header'),
  ].join('')}</Row>`;

  const bodyRows = items
    .map((item, idx) => {
      const entry = sheet.entries[item.productId] ?? buildDefaultEntryFromItem(item);
      const m = computeDailyRowMetrics(item, entry);
      const satuan =
        item.satuan ??
        (item.productType === 'Minuman' ? 'BTL' : item.productType === 'Sembako' ? 'PAK' : 'PCS');
      return `<Row>${[
        cellNum(idx + 1),
        cellStr(item.supplierName),
        cellStr(item.productName),
        cellStr(item.productType),
        cellStr(satuan),
        cellNum(1),
        cellNum(item.sellingPrice),
        cellNum(item.hpp),
        cellNum(entry.stokAwal),
        cellNum(entry.inA),
        cellNum(entry.stockA),
        cellNum(m.outA),
        cellNum(m.penjualanA),
        cellNum(m.labaA),
        cellNum(entry.inB),
        cellNum(entry.stockB),
        cellNum(m.outB),
        cellNum(m.penjualanB),
        cellNum(m.labaB),
        cellNum(m.totalIn),
        cellNum(m.totalOut),
        cellNum(m.totalPenjualan),
        cellNum(m.totalLaba),
        cellStr(`${m.persentase}%`),
      ].join('')}</Row>`;
    })
    .join('');

  return `<Worksheet ss:Name="${sheetName}"><Table>${topRows}${groupHeader}${bodyRows}</Table></Worksheet>`;
}

export function exportStoWorkbookExcel(
  items: StoStockItem[],
  dailySheets: Record<number, StoDailySheet>,
  collectedCash: number,
  aktualBuku: number
): void {
  const laporanXml = buildLaporanWorksheet(items, collectedCash, aktualBuku);
  const sortedDays = Object.keys(dailySheets)
    .map(Number)
    .filter((d) => !Number.isNaN(d))
    .sort((a, b) => a - b);

  const dailyXml = sortedDays
    .map((day) => buildDailyWorksheet(items, dailySheets[day]))
    .join('');

  const workbook = `<?xml version="1.0" encoding="UTF-8"?>
<?mso-application progid="Excel.Sheet"?>
<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet"
 xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">
 <Styles>
  <Style ss:ID="Header"><Font ss:Bold="1" ss:Color="#FFFFFF"/><Interior ss:Color="#165239" ss:Pattern="Solid"/></Style>
  <Style ss:ID="SubHeader"><Font ss:Bold="1" ss:Color="#18221D"/><Interior ss:Color="#FAF8F2" ss:Pattern="Solid"/></Style>
  <Style ss:ID="BoldNum"><Font ss:Bold="1" ss:Color="#18221D"/></Style>
 </Styles>
 ${laporanXml}
 ${dailyXml}
</Workbook>`;

  const blob = new Blob(['\uFEFF' + workbook], { type: 'application/vnd.ms-excel;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `laporan_penjualan_sto_kopkar_${new Date().toISOString().slice(0, 10)}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
