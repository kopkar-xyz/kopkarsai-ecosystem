import type { StoStockItem } from './stoData';

export interface StoDailyEntry {
  productId: string;
  stokAwal: number;
  inA: number;
  stockA: number;
  inB: number;
  stockB: number;
}

export interface StoDailySheet {
  dayNumber: number;
  dateLabel: string;
  picName: string;
  aktualBukuA: number;
  aktualBukuB: number;
  entries: Record<string, StoDailyEntry>;
  savedAt?: string;
}

const STORAGE_KEY_DAILY = 'kopkar_sto_daily_sheets_v1';

export function buildDefaultEntryFromItem(item: StoStockItem): StoDailyEntry {
  const stokAwal = item.openingStock ?? 0;
  const totalIn = item.qtyIncoming;
  const inA = Math.ceil(totalIn * 0.6);
  const inB = Math.max(0, totalIn - inA);
  const recordedOut = (item.soldKasirOffline ?? 0) + (item.soldOnline ?? 0);
  const outTotal =
    recordedOut > 0 ? recordedOut : Math.max(0, stokAwal + totalIn - item.physicalRemaining);
  const outA = Math.ceil(outTotal * 0.6);
  const stockA = Math.max(0, stokAwal + inA - outA);
  const stockB = item.physicalRemaining;

  return {
    productId: item.productId,
    stokAwal,
    inA,
    stockA,
    inB,
    stockB,
  };
}

export function createDailySheetFromItems(
  dayNumber: number,
  items: StoStockItem[],
  picName = 'Admin Toko'
): StoDailySheet {
  const entries: Record<string, StoDailyEntry> = {};
  let totalPenjualanA = 0;
  let totalPenjualanB = 0;

  for (const item of items) {
    const entry = buildDefaultEntryFromItem(item);
    entries[item.productId] = entry;
    const outA = Math.max(0, entry.stokAwal + entry.inA - entry.stockA);
    const outB = Math.max(0, entry.stockA + entry.inB - entry.stockB);
    totalPenjualanA += outA * item.sellingPrice;
    totalPenjualanB += outB * item.sellingPrice;
  }

  const now = new Date();
  const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return {
    dayNumber,
    dateLabel: `${ym}-${String(dayNumber).padStart(2, '0')}`,
    picName,
    aktualBukuA: totalPenjualanA,
    aktualBukuB: totalPenjualanB,
    entries,
  };
}

export function loadDailySheets(items: StoStockItem[]): Record<number, StoDailySheet> {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_DAILY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<number, StoDailySheet>;
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {
    // ignore storage parse failure
  }
  const todayDay = new Date().getDate();
  return {
    [todayDay]: createDailySheetFromItems(todayDay, items),
  };
}

export function saveDailySheets(sheets: Record<number, StoDailySheet>): void {
  try {
    localStorage.setItem(STORAGE_KEY_DAILY, JSON.stringify(sheets));
  } catch {
    // ignore storage quota failure
  }
}

export function computeDailyRowMetrics(item: StoStockItem, entry: StoDailyEntry) {
  const outA = Math.max(0, entry.stokAwal + entry.inA - entry.stockA);
  const penjualanA = outA * item.sellingPrice;
  const labaA = penjualanA - outA * item.hpp;

  const outB = Math.max(0, entry.stockA + entry.inB - entry.stockB);
  const penjualanB = outB * item.sellingPrice;
  const labaB = penjualanB - outB * item.hpp;

  const totalIn = entry.inA + entry.inB;
  const totalOut = outA + outB;
  const totalPenjualan = penjualanA + penjualanB;
  const totalLaba = labaA + labaB;
  const persentase = totalPenjualan > 0 ? Math.round((totalLaba / totalPenjualan) * 100) : 0;

  return {
    outA,
    penjualanA,
    labaA,
    outB,
    penjualanB,
    labaB,
    totalIn,
    totalOut,
    totalPenjualan,
    totalLaba,
    persentase,
    stokAkhir: entry.stockB,
  };
}

export function computeDailySheetSummary(items: StoStockItem[], sheet: StoDailySheet) {
  let totalInA = 0;
  let totalStockA = 0;
  let totalOutA = 0;
  let totalPenjualanA = 0;
  let totalLabaA = 0;

  let totalInB = 0;
  let totalStockB = 0;
  let totalOutB = 0;
  let totalPenjualanB = 0;
  let totalLabaB = 0;

  for (const item of items) {
    const entry = sheet.entries[item.productId] ?? buildDefaultEntryFromItem(item);
    const m = computeDailyRowMetrics(item, entry);
    totalInA += entry.inA;
    totalStockA += entry.stockA;
    totalOutA += m.outA;
    totalPenjualanA += m.penjualanA;
    totalLabaA += m.labaA;

    totalInB += entry.inB;
    totalStockB += entry.stockB;
    totalOutB += m.outB;
    totalPenjualanB += m.penjualanB;
    totalLabaB += m.labaB;
  }

  const totalUangTerkumpul = totalPenjualanA + totalPenjualanB;
  const aktualBuku = sheet.aktualBukuA + sheet.aktualBukuB;
  const selisihA = sheet.aktualBukuA - totalPenjualanA;
  const selisihB = sheet.aktualBukuB - totalPenjualanB;
  const selisih = selisihA + selisihB;
  const totalLaba = totalLabaA + totalLabaB;
  const keuntunganBersih = totalLaba + selisih;
  const modal = totalUangTerkumpul - totalLaba;
  const totalIn = totalInA + totalInB;
  const totalOut = totalOutA + totalOutB;
  const minusKas = selisih < 0 ? Math.abs(selisih) : 0;

  return {
    totalInA,
    totalStockA,
    totalOutA,
    totalPenjualanA,
    totalLabaA,
    totalInB,
    totalStockB,
    totalOutB,
    totalPenjualanB,
    totalLabaB,
    totalUangTerkumpul,
    aktualBuku,
    selisihA,
    selisihB,
    selisih,
    minusKas,
    totalLaba,
    keuntunganBersih,
    modal,
    totalIn,
    totalOut,
  };
}
