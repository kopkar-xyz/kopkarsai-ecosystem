import React, { useState } from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  Download,
  FileSpreadsheet,
  Minus,
  Package,
  Plus,
  RotateCcw,
  Search,
  Store,
  X,
} from 'lucide-react';
import { useKopkarRole } from '../app/auth/RoleContext';
import { useRouter } from '../app/router';
import { useProductStore } from '../features/product-submission/context/ProductStoreContext';
import { CATALOG_PRODUCTS } from '../features/products/data/catalogProductsData';
import {
  loadCustomCatalogProducts,
  loadProductStatusMap,
  saveProductStatus,
} from '../features/products/data/productStatusStore';
import type { CatalogProductStatus } from '../components/ui/ProductCard';
import { StoStockEntryModal } from '../features/sto/components/StoStockEntryModal';
import { ModalPortal } from '../components/ui/ModalPortal';
import { TablePagination } from '../components/ui/TablePagination';
import { formatCurrencyIDR } from '../lib/utils';
import { exportToExcel } from '../lib/exportExcel';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';
import {
  loadStoHistory,
  loadStoItems,
  saveStoHistory,
  saveStoItems,
  type StoHistoryRecord,
  type StoStockItem,
} from '../features/sto/data/stoData';
import { StoKasirImportPanel } from '../features/sto/components/StoKasirImportPanel';
import {
  StoLaporanMutasiTable,
  computeStoRowMetrics,
} from '../features/sto/components/StoLaporanMutasiTable';
import { StoProcessModal } from '../features/sto/components/StoProcessModal';
import {
  buildDefaultEntryFromItem,
  computeDailyRowMetrics,
  computeDailySheetSummary,
  createDailySheetFromItems,
  loadDailySheets,
  saveDailySheets,
  type StoDailyEntry,
  type StoDailySheet,
} from '../features/sto/data/stoDailyData';
import { exportStoWorkbookExcel } from '../features/sto/utils/stoExcelExport';

/**
 * StoManagementView — Alur 1.4 & Alur 2.3:
 * Pembagian stok Etalase Toko vs ichibasai.com, Input Produk Toko, Import Kasir Offline, & STO Sore.
 */
export const StoManagementView: React.FC = () => {
  const { currentUser } = useKopkarRole();
  const { navigate } = useRouter();
  const { setSelectedProductId } = useProductStore();
  const isAdmin = currentUser.role === 'ADMIN_TOKO';
  const isSupplier = currentUser.role === 'SUPPLIER';
  const supplierName = currentUser.supplierBusinessName ?? currentUser.name;

  const findCatalogProduct = (item: StoStockItem) => {
    const allCatalog = [...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS];
    return (
      allCatalog.find((p) => p.id === item.productId) ??
      allCatalog.find((p) => p.name.toLowerCase() === item.productName.toLowerCase()) ??
      allCatalog.find((p) => p.name.toLowerCase().includes(item.productName.toLowerCase()))
    );
  };

  const handleOpenProductDetail = (item: StoStockItem) => {
    const matched = findCatalogProduct(item);
    setSelectedProductId(matched ? matched.id : item.productId);
    navigate('/products/detail');
  };

  const [tab, setTab] = useState<'ALLOCATION' | 'OPNAME'>('ALLOCATION');
  const [reportTab, setReportTab] = useState<'MUTASI' | 'HISTORY'>('MUTASI');
  const [stoPage, setStoPage] = useState(1);
  const [historyPage, setHistoryPage] = useState(1);
  const STO_PAGE_SIZE = 8;
  const [items, setItems] = useState<StoStockItem[]>(loadStoItems);
  const [history, setHistory] = useState<StoHistoryRecord[]>(loadStoHistory);
  const [activeDay, setActiveDay] = useState<number>(() => new Date().getDate());
  const [dailySheets, setDailySheets] = useState<Record<number, StoDailySheet>>(() =>
    loadDailySheets(loadStoItems())
  );
  const [collectedCashInput, setCollectedCashInput] = useState<string>('');
  const [productStatusMap, setProductStatusMap] = useState<Record<string, CatalogProductStatus>>(loadProductStatusMap);
  const [unitFilter, setUnitFilter] = useState<'ALL' | 'SAI-B' | 'SAI-T'>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'TOKO_FISIK' | 'SUPPLIER'>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AKTIF' | 'NONAKTIF'>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');
  const [exportMonth, setExportMonth] = useState<string>(() => new Date().toISOString().slice(0, 7));
  const [searchQuery, setSearchQuery] = useState('');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isImportKasirOpen, setIsImportKasirOpen] = useState(false);
  const [isAddStockOpen, setIsAddStockOpen] = useState(false);
  const [pendingStoItem, setPendingStoItem] = useState<StoStockItem | null>(null);

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 2600);
  };

  const getItemActiveStatus = (item: StoStockItem): 'AKTIF' | 'NONAKTIF' => {
    const matched = findCatalogProduct(item);
    const direct = productStatusMap[item.productId];
    if (direct === 'NONAKTIF') return 'NONAKTIF';
    if (direct === 'AKTIF') return 'AKTIF';
    if (matched) {
      const catStatus = productStatusMap[matched.id] ?? matched.productStatus;
      if (catStatus === 'NONAKTIF') return 'NONAKTIF';
    }
    return 'AKTIF';
  };

  const handleToggleItemStatus = (item: StoStockItem) => {
    if (!isAdmin) return;
    const current = getItemActiveStatus(item);
    const nextStatus: 'AKTIF' | 'NONAKTIF' = current === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
    const matched = findCatalogProduct(item);
    saveProductStatus(item.productId, nextStatus);
    if (matched && matched.id !== item.productId) {
      saveProductStatus(matched.id, nextStatus);
    }
    setProductStatusMap(loadProductStatusMap());
    logAdminChange({
      scope: 'sto',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Ubah Status Produk',
      target: `${item.productName} (${item.sku})`,
      detail: `Status produk diubah menjadi ${nextStatus}`,
    });
    notify(`Status ${item.productName} diubah menjadi ${nextStatus}.`);
  };

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const visibleItems = items.filter((it) => {
    if (isSupplier && it.supplierName !== supplierName) return false;
    if (unitFilter !== 'ALL' && it.unit !== unitFilter) return false;
    if (sourceFilter === 'TOKO_FISIK' && it.sourceType !== 'TOKO_FISIK') return false;
    if (sourceFilter === 'SUPPLIER' && it.sourceType === 'TOKO_FISIK') return false;
    if (statusFilter !== 'ALL' && getItemActiveStatus(it) !== statusFilter) return false;
    if (normalizedQuery) {
      const hay = `${it.productName} ${it.sku} ${it.supplierName} ${it.unit}`.toLowerCase();
      if (!hay.includes(normalizedQuery)) return false;
    }
    return true;
  });

  const visibleHistory = history.filter((h) => {
    if (dateFilter) {
      const [y, m, d] = dateFilter.split('-');
      const dayNum = String(Number(d));
      const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
      const mLabel = monthNames[Math.max(0, Number(m) - 1)] ?? '';
      const target1 = `${dayNum} ${mLabel} ${y}`;
      const target2 = `${d} ${mLabel} ${y}`;
      if (!h.date.includes(target1) && !h.date.includes(target2) && !h.date.includes(dateFilter)) {
        return false;
      }
    }
    if (!normalizedQuery) return true;
    return `${h.productName} ${h.date} ${h.recordedAt} ${h.id}`.toLowerCase().includes(normalizedQuery);
  });

  const updateAllocation = (
    productId: string,
    stockGudang: number,
    stockEtalase: number,
    stockIchibasai: number
  ) => {
    const gudang = Math.max(0, stockGudang);
    const etalase = Math.max(0, stockEtalase);
    const ichibasai = Math.max(0, stockIchibasai);
    const targetItem = items.find((i) => i.productId === productId);
    const next = items.map((it) =>
      it.productId === productId
        ? {
            ...it,
            stockGudang: gudang,
            stockEtalase: etalase,
            stockIchibasai: ichibasai,
            qtyIncoming: gudang + etalase + ichibasai,
          }
        : it
    );
    setItems(next);
    saveStoItems(next);
    if (targetItem) {
      logAdminChange({
        scope: 'sto',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Ubah Alokasi Stok',
        target: `${targetItem.productName} (${targetItem.sku})`,
        detail: `Gudang: ${gudang} · Fisik (Etalase): ${etalase} · Online: ${ichibasai} (Total ${gudang + etalase + ichibasai} pcs)`,
      });
    }
  };

  const handleApplyKasirSales = (salesMap: Record<string, number>, batchLabel: string) => {
    const next = items.map((it) => {
      const kasirSold = salesMap[it.sku.toLowerCase()] ?? salesMap[it.productName.toLowerCase()];
      if (kasirSold === undefined) return it;
      const onlineSold = it.soldOnline ?? 0;
      const remaining = Math.max(0, it.qtyIncoming - kasirSold - onlineSold);
      return { ...it, soldKasirOffline: kasirSold, physicalRemaining: remaining };
    });
    setItems(next);
    saveStoItems(next);
    logAdminChange({
      scope: 'sto',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Import Penjualan Kasir',
      target: `${Object.keys(salesMap).length / 2} SKU (${batchLabel})`,
      detail: 'Rekonsiliasi data penjualan kasir offline ke sisa stok STO (anti-duplikasi tercatat)',
    });
    notify('Data penjualan kasir offline berhasil direkonsiliasi ke STO.');
  };

  const handleProcessModalSubmit = (payload: {
    dayNumber: number;
    picName: string;
    entry: StoDailyEntry;
    aktualBukuA: number;
    aktualBukuB: number;
    reason: string;
  }) => {
    if (!pendingStoItem) return;
    const item = pendingStoItem;
    const baseSheet =
      dailySheets[payload.dayNumber] ??
      createDailySheetFromItems(payload.dayNumber, items, payload.picName);
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const nextSheet: StoDailySheet = {
      ...baseSheet,
      picName: payload.picName,
      aktualBukuA: payload.aktualBukuA,
      aktualBukuB: payload.aktualBukuB,
      savedAt: nowTime,
      entries: {
        ...baseSheet.entries,
        [item.productId]: payload.entry,
      },
    };
    const nextSheets = { ...dailySheets, [payload.dayNumber]: nextSheet };
    setActiveDay(payload.dayNumber);
    setDailySheets(nextSheets);
    saveDailySheets(nextSheets);

    const m = computeDailyRowMetrics(item, payload.entry);
    const nextItems = items.map((it) =>
      it.productId === item.productId
        ? {
            ...it,
            openingStock: payload.entry.stokAwal,
            qtyIncoming: m.totalIn,
            soldKasirOffline: m.totalOut,
            soldOnline: 0,
            physicalRemaining: m.stokAkhir,
            isStoRecorded: true,
            isRemainderReturned: it.isPerishable,
          }
        : it
    );
    setItems(nextItems);
    saveStoItems(nextItems);

    const summary = computeDailySheetSummary(nextItems, nextSheet);
    setCollectedCashInput(String(summary.aktualBuku));

    const record: StoHistoryRecord = {
      id: `STO-${Date.now().toString().slice(-6)}`,
      date: nextSheet.dateLabel,
      recordedAt: `${nowTime} WIB (PIC: ${payload.picName})`,
      productName: item.productName,
      qtyIncoming: m.totalIn,
      soldQty: m.totalOut,
      physicalRemaining: m.stokAkhir,
      supplierSettlement: m.totalOut * item.hpp,
    };
    const nextHistory = [record, ...history];
    setHistory(nextHistory);
    saveStoHistory(nextHistory);

    logAdminChange({
      scope: 'sto',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: `Catat STO Hari ke-${payload.dayNumber} (Shift A & B)`,
      target: item.productName,
      detail: `PIC: ${payload.picName} · Awal ${payload.entry.stokAwal} · IN ${m.totalIn} · OUT ${m.totalOut} · Sisa ${m.stokAkhir} · ${payload.reason}`,
    });
    notify(
      item.isPerishable
        ? `STO ${item.productName} (Shift A & B) dicatat & disinkronkan (KK-BR-007).`
        : `STO ${item.productName} (Shift A & B) berhasil dicatat.`
    );
    setPendingStoItem(null);
  };

  const handleConfirmHandover = (historyId: string) => {
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    const nextHistory = history.map((h) =>
      h.id === historyId
        ? { ...h, handoverStatus: 'SUDAH_DIAMBIL' as const, supplierConfirmedAt: `${nowTime} (${currentUser.name})` }
        : h
    );
    setHistory(nextHistory);
    saveStoHistory(nextHistory);
    const rec = history.find((h) => h.id === historyId);
    if (rec) {
      logAdminChange({
        scope: 'sto',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Konfirmasi Ambil Sisa Produk (KK-BR-007)',
        target: rec.productName,
        detail: `Sisa fisik ${rec.physicalRemaining} pcs dikonfirmasi sudah diambil pada ${nowTime}`,
      });
    }
    notify('Pengambilan sisa produk dikonfirmasi (KK-BR-007).');
  };

  const handleExportStoExcel = () => {
    if (reportTab === 'HISTORY') {
      exportToExcel(
        `riwayat_sto_${exportMonth}`,
        'Riwayat STO',
        [
          { header: 'Tanggal & Waktu', value: (h) => `${h.date} ${h.recordedAt}` },
          { header: 'Produk', value: (h) => h.productName },
          { header: 'Stok Masuk', value: (h) => h.qtyIncoming },
          { header: 'Terjual', value: (h) => h.soldQty },
          { header: 'Sisa Fisik', value: (h) => h.physicalRemaining },
          { header: 'Hak Supplier (Rp)', value: (h) => h.supplierSettlement },
        ],
        visibleHistory
      );
      return;
    }
    exportStoWorkbookExcel(visibleItems, dailySheets, collectedCash, stoTotals.penjualan);
    notify(`Laporan bulanan STO (${exportMonth}) berhasil diekspor.`);
  };

  const runningPeriodLabel = (() => {
    const [y, m] = exportMonth.split('-').map(Number);
    const monthLong = [
      'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
      'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
    ];
    const mName = monthLong[(m || 12) - 1] ?? 'Desember';
    const now = new Date();
    const isCurrentMonth = now.getFullYear() === y && now.getMonth() + 1 === m;
    const endDay = isCurrentMonth ? now.getDate() : new Date(y || 2026, m || 12, 0).getDate();
    return `1 ${mName} ${y} s/d ${endDay} ${mName} ${y}`;
  })();

  const totalGudang = visibleItems.reduce((s, i) => s + (i.stockGudang ?? 0), 0);
  const totalEtalase = visibleItems.reduce((s, i) => s + i.stockEtalase, 0);
  const totalIchibasai = visibleItems.reduce((s, i) => s + i.stockIchibasai, 0);
  const totalAllocated = totalGudang + totalEtalase + totalIchibasai;
  const pctGudang = totalAllocated > 0 ? Math.round((totalGudang / totalAllocated) * 100) : 0;
  const pctFisik = totalAllocated > 0 ? Math.round((totalEtalase / totalAllocated) * 100) : 0;
  const pctOnline = totalAllocated > 0 ? Math.max(0, 100 - pctGudang - pctFisik) : 0;

  const stoTotals = visibleItems.reduce(
    (acc, it) => {
      const m = computeStoRowMetrics(it);
      acc.penjualan += m.penjualan;
      acc.laba += m.laba;
      acc.out += m.qtyOut;
      return acc;
    },
    { penjualan: 0, laba: 0, out: 0 }
  );
  const collectedCash =
    collectedCashInput.trim() === '' ? stoTotals.penjualan : Math.max(0, Number(collectedCashInput) || 0);
  const cashDiff = collectedCash - stoTotals.penjualan;

  const activeDailySheet: StoDailySheet =
    dailySheets[activeDay] ?? createDailySheetFromItems(activeDay, items, currentUser.name);

  return (
    <div className="space-y-4 animate-fadeIn">
      {toastMsg && (
        <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#B7DFC7] text-xs font-medium text-[#165239] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Combined Header & Search/Filter Card */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] shadow-2xs select-none">
        <div className="px-4 py-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] sm:text-[17.5px] font-medium text-[#18221D]">
              Alokasi Stok Etalase &amp; PO Suplai
            </h2>
            <p className="text-[12px] font-normal text-[#7A867E] mt-0.5">
              <span className="tabular-nums">{totalAllocated} unit tercatat</span> ({pctGudang}% gudang, {pctFisik}% fisik, {pctOnline}% online)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={() => setIsAddStockOpen(true)}
                  className="h-9 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Input Stok Masuk</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsImportKasirOpen(true)}
                  className="h-9 px-3.5 rounded-xl bg-[#EAF4EE] hover:bg-[#DCECE2] border border-[#B7DFC7] text-[#165239] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Import Penjualan Kasir</span>
                </button>
              </>
            )}

            <div className="flex items-center gap-1.5">
              <input
                type="month"
                value={exportMonth}
                onChange={(e) => setExportMonth(e.target.value)}
                aria-label="Pilih bulan export laporan STO"
                className="h-9 px-2.5 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[12px] text-[#18221D]"
              />
              <button
                type="button"
                onClick={handleExportStoExcel}
                className="h-9 px-4 rounded-xl bg-white hover:bg-[#FAF7EE] border border-[#EAE4D3] text-[#18221D] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Download className="w-3.5 h-3.5 text-[#165239]" />
                <span>Export Bulanan</span>
              </button>
            </div>
          </div>
        </div>

        <div className="px-4 py-3 sm:px-5 border-t border-[#F0EBDC] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="relative w-full sm:max-w-sm">
            <Search className="w-4 h-4 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari SKU, nama produk, atau supplier..."
              aria-label="Cari SKU, nama produk, atau supplier"
              className="w-full h-9 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl pl-9 pr-8 text-[12.5px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Hapus pencarian"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#7A867E] hover:text-[#18221D] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  const val = e.target.value;
                  setDateFilter(val);
                  if (val) {
                    const dayNum = Number(val.slice(8, 10));
                    if (dayNum >= 1 && dayNum <= 31) setActiveDay(dayNum);
                  }
                }}
                aria-label="Filter tanggal STO"
                className="h-8 px-2.5 rounded-xl border border-[#EAE4D3] bg-[#FAF7EE] text-[11.5px] font-medium text-[#526058]"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="text-[11px] text-[#B91C1C] hover:underline px-1 cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>
            {reportTab !== 'HISTORY' && (
              <>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'AKTIF' | 'NONAKTIF')}
                  aria-label="Filter status produk"
                  className="h-8 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF7EE] text-[11.5px] font-medium text-[#526058] focus:outline-none focus:border-[#165239] cursor-pointer"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="AKTIF">AKTIF</option>
                  <option value="NONAKTIF">NONAKTIF</option>
                </select>
                <select
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value as 'ALL' | 'TOKO_FISIK' | 'SUPPLIER')}
                  aria-label="Filter sumber stok"
                  className="h-8 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF7EE] text-[11.5px] font-medium text-[#526058] focus:outline-none focus:border-[#165239] cursor-pointer"
                >
                  <option value="ALL">Semua Sumber</option>
                  <option value="TOKO_FISIK">Toko Fisik</option>
                  <option value="SUPPLIER">Supplier ACC</option>
                </select>
              </>
            )}
            <div className="inline-flex items-center p-0.5 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3]">
              {(['ALL', 'SAI-B', 'SAI-T'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnitFilter(u)}
                  className={`px-3 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                    unitFilter === u ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
                  }`}
                >
                  {u === 'ALL' ? 'Semua' : u}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 4 KPI Cards (Selaras Laporan Penjualan & STO) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 select-none">
        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">Total Stok Masuk (IN)</div>
            <div className="flex items-baseline gap-1 mt-1 leading-tight">
              <span className="text-[22px] sm:text-[24px] font-normal text-[#18221D] tabular-nums">{totalAllocated}</span>
              <span className="text-[12px] font-normal text-[#7A867E]">unit</span>
            </div>
            <div className="text-[10.5px] sm:text-[11px] font-normal text-[#15803D] mt-1 truncate">
              {totalEtalase} fisik ({pctFisik}%) · {totalIchibasai} online ({pctOnline}%)
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
            <Store className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">Aktual Buku (Penjualan)</div>
            <div className="text-[20px] sm:text-[24px] font-normal text-[#18221D] leading-tight mt-1 tabular-nums truncate">
              {formatCurrencyIDR(stoTotals.penjualan)}
            </div>
            <div className="text-[10.5px] sm:text-[11px] font-normal text-[#7A867E] mt-1">
              {stoTotals.out} unit terjual (OUT)
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[#165239] flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">Total Laba Koperasi</div>
            <div className="text-[20px] sm:text-[24px] font-normal text-[#165239] leading-tight mt-1 tabular-nums truncate">
              {formatCurrencyIDR(stoTotals.laba)}
            </div>
            <div className="text-[10.5px] sm:text-[11px] font-normal text-[#15803D] mt-1">
              {stoTotals.penjualan > 0 ? Math.round((stoTotals.laba / stoTotals.penjualan) * 100) : 0}% margin rata-rata
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
            <ClipboardCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex flex-col justify-between gap-1.5 shadow-2xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] sm:text-[12px] font-normal text-[#526058]">Uang Terkumpul &amp; Selisih</span>
            <span
              className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium tabular-nums ${
                cashDiff === 0
                  ? 'bg-[#EAF4EE] text-[#15803D]'
                  : cashDiff > 0
                    ? 'bg-[#FEF3C7] text-[#B45309]'
                    : 'bg-[#FEE2E2] text-[#B91C1C]'
              }`}
            >
              {cashDiff === 0 ? 'Cocok' : `${cashDiff > 0 ? '+' : ''}${formatCurrencyIDR(cashDiff)}`}
            </span>
          </div>
          {isAdmin ? (
            <input
              type="number"
              min={0}
              value={collectedCashInput}
              onChange={(e) => setCollectedCashInput(e.target.value)}
              placeholder={String(stoTotals.penjualan)}
              aria-label="Total uang terkumpul"
              className="w-full h-9 px-2.5 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[14px] font-medium text-[#18221D] tabular-nums focus:outline-none focus:border-[#165239]"
            />
          ) : (
            <div className="text-[20px] sm:text-[22px] font-normal text-[#18221D] tabular-nums truncate">
              {formatCurrencyIDR(collectedCash)}
            </div>
          )}
          <div className="text-[10.5px] text-[#7A867E] truncate">
            Selisih terhadap aktual buku
          </div>
        </div>
      </div>

      {/* Combined Tabs & Table Card */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] shadow-2xs overflow-hidden">
        <div className="px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EBDC]">
          <div className="inline-flex flex-wrap gap-1 bg-[#FAF7EE] p-1 rounded-xl border border-[#EAE4D3]">
            {[
              { id: 'ALLOCATION' as const, label: 'Alokasi Gudang, Fisik & Online' },
              { id: 'OPNAME' as const, label: 'STO' },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3.5 py-1.5 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                  tab === t.id ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <span className="text-[12px] font-normal text-[#7A867E] tabular-nums">
            {visibleItems.length} SKU ditampilkan
          </span>
        </div>

        {tab === 'ALLOCATION' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11.5px] text-[#526058]">
                <tr>
                  <th className="py-3 px-4 font-medium">SKU &amp; Produk</th>
                  <th className="py-3 px-4 font-medium">Harga &amp; Sumber</th>
                  <th className="py-3 px-4 font-medium">Stok Gudang</th>
                  <th className="py-3 px-4 font-medium">Fisik (Etalase)</th>
                  <th className="py-3 px-4 font-medium">Online (Katalog)</th>
                  <th className="py-3 px-4 font-medium">Total</th>
                  <th className="py-3 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBDC]">
                {visibleItems.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 px-4 text-center text-[12.5px] text-[#7A867E]">
                      Tidak ada produk stok yang cocok dengan filter atau pencarian.
                    </td>
                  </tr>
                ) : (
                  visibleItems
                    .slice((stoPage - 1) * STO_PAGE_SIZE, stoPage * STO_PAGE_SIZE)
                    .map((it) => (
                    <tr key={it.productId} className="hover:bg-[#FAF8F2]/60 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleOpenProductDetail(it)}
                            className="text-left text-[12.5px] font-medium text-[#18221D] hover:text-[#165239] hover:underline cursor-pointer"
                          >
                            {it.productName}
                          </button>
                          {(() => {
                            const activeStatus = getItemActiveStatus(it);
                            const isActive = activeStatus === 'AKTIF';
                            return isAdmin ? (
                              <button
                                type="button"
                                onClick={() => handleToggleItemStatus(it)}
                                title="Klik untuk ubah status AKTIF / NONAKTIF"
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border cursor-pointer transition-colors ${
                                  isActive
                                    ? 'bg-[#EAF4EE] border-[#B7DFC7] text-[#15803D] hover:bg-[#DCECE2]'
                                    : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C] hover:bg-[#FEE2E2]'
                                }`}
                              >
                                {activeStatus}
                              </button>
                            ) : (
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                  isActive
                                    ? 'bg-[#EAF4EE] border-[#B7DFC7] text-[#15803D]'
                                    : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C]'
                                }`}
                              >
                                {activeStatus}
                              </span>
                            );
                          })()}
                        </div>
                        <div className="text-[11px] font-normal text-[#7A867E] font-mono mt-0.5">
                          {it.sku} · {it.unit} · {it.supplierName}
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="text-[12.5px] font-medium text-[#165239] tabular-nums">{formatCurrencyIDR(it.sellingPrice)}</span>
                        {it.originalPrice && <span className="ml-1.5 text-[11px] line-through text-[#7A867E]">{formatCurrencyIDR(it.originalPrice)}</span>}
                        <div className="text-[11px] font-normal text-[#7A867E] mt-0.5">{it.sourceType === 'TOKO_FISIK' ? 'Produksi Sendiri' : 'Supplier ACC'}</div>
                      </td>
                      <td className="py-3.5 px-4">
                        {isAdmin ? (
                          <div className="inline-flex items-center gap-1 rounded-xl border border-[#BFDBFE] bg-[#EFF6FF] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateAllocation(it.productId, (it.stockGudang ?? 0) - 1, it.stockEtalase, it.stockIchibasai)}
                              aria-label={`Kurangi stok gudang ${it.productName}`}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-[#DBEAFE] border border-[#BFDBFE] flex items-center justify-center text-[#1D4ED8] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={it.stockGudang ?? 0}
                              onChange={(e) => updateAllocation(it.productId, Number(e.target.value) || 0, it.stockEtalase, it.stockIchibasai)}
                              className="w-12 h-7 text-center bg-transparent text-[12.5px] font-medium text-[#1D4ED8] tabular-nums focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => updateAllocation(it.productId, (it.stockGudang ?? 0) + 1, it.stockEtalase, it.stockIchibasai)}
                              aria-label={`Tambah stok gudang ${it.productName}`}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-[#DBEAFE] border border-[#BFDBFE] flex items-center justify-center text-[#1D4ED8] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[12.5px] font-medium text-[#1D4ED8] tabular-nums">{it.stockGudang ?? 0}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {isAdmin ? (
                          <div className="inline-flex items-center gap-1 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateAllocation(it.productId, it.stockGudang ?? 0, it.stockEtalase - 1, it.stockIchibasai)}
                              aria-label={`Kurangi stok fisik ${it.productName}`}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-[#F3EDE0] border border-[#EAE4D3] flex items-center justify-center text-[#526058] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={it.stockEtalase}
                              onChange={(e) => updateAllocation(it.productId, it.stockGudang ?? 0, Number(e.target.value) || 0, it.stockIchibasai)}
                              className="w-12 h-7 text-center bg-transparent text-[12.5px] font-medium text-[#18221D] tabular-nums focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => updateAllocation(it.productId, it.stockGudang ?? 0, it.stockEtalase + 1, it.stockIchibasai)}
                              aria-label={`Tambah stok fisik ${it.productName}`}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-[#F3EDE0] border border-[#EAE4D3] flex items-center justify-center text-[#526058] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[12.5px] font-medium text-[#18221D] tabular-nums">{it.stockEtalase}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {isAdmin ? (
                          <div className="inline-flex items-center gap-1 rounded-xl border border-[#FDE68A] bg-[#FFFBEB] p-0.5">
                            <button
                              type="button"
                              onClick={() => updateAllocation(it.productId, it.stockGudang ?? 0, it.stockEtalase, it.stockIchibasai - 1)}
                              aria-label={`Kurangi stok online ${it.productName}`}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309] cursor-pointer"
                            >
                              <Minus className="w-3 h-3" />
                            </button>
                            <input
                              type="number"
                              min={0}
                              value={it.stockIchibasai}
                              onChange={(e) => updateAllocation(it.productId, it.stockGudang ?? 0, it.stockEtalase, Number(e.target.value) || 0)}
                              className="w-12 h-7 text-center bg-transparent text-[12.5px] font-medium text-[#B45309] tabular-nums focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={() => updateAllocation(it.productId, it.stockGudang ?? 0, it.stockEtalase, it.stockIchibasai + 1)}
                              aria-label={`Tambah stok online ${it.productName}`}
                              className="w-7 h-7 rounded-lg bg-white hover:bg-[#FEF3C7] border border-[#FDE68A] flex items-center justify-center text-[#B45309] cursor-pointer"
                            >
                              <Plus className="w-3 h-3" />
                            </button>
                          </div>
                        ) : (
                          <span className="text-[12.5px] font-medium text-[#B45309] tabular-nums">{it.stockIchibasai}</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-[#EAF4EE] text-[#165239] text-[11.5px] font-medium tabular-nums">
                          {(it.stockGudang ?? 0) + it.stockEtalase + it.stockIchibasai} {it.satuan || 'pcs'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          {isAdmin && (
                            it.isStoRecorded ? (
                              <span className="px-2.5 py-1 rounded-lg bg-[#EAF4EE] text-[#15803D] text-[11px] font-medium">
                                STO ✓
                              </span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setPendingStoItem(it)}
                                title="Catat STO untuk SKU ini"
                                className="px-2.5 py-1.5 rounded-lg bg-[#FAF8F2] hover:bg-[#EAF4EE] border border-[#EAE4D3] text-[#165239] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>Catat STO</span>
                              </button>
                            )
                          )}
                          <button
                            type="button"
                            onClick={() => handleOpenProductDetail(it)}
                            className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#FAF7EE] border border-[#EAE4D3] text-[#18221D] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <span>Detail</span>
                            <ArrowUpRight className="w-3 h-3 text-[#526058]" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
            <TablePagination
              totalItems={visibleItems.length}
              page={stoPage}
              pageSize={STO_PAGE_SIZE}
              onPageChange={setStoPage}
              itemLabel="SKU stok"
            />
          </div>
        )}

        {tab === 'OPNAME' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11.5px] text-[#526058]">
                <tr>
                  <th className="py-3 px-4 font-medium">SKU &amp; Produk</th>
                  <th className="py-3 px-4 font-medium">Masuk</th>
                  <th className="py-3 px-4 font-medium">Sisa Fisik</th>
                  <th className="py-3 px-4 font-medium">Terjual</th>
                  <th className="py-3 px-4 font-medium">Hak Supplier</th>
                  <th className="py-3 px-4 font-medium text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBDC]">
                {visibleItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 px-4 text-center text-[12.5px] text-[#7A867E]">
                      Tidak ada produk stok yang cocok dengan filter atau pencarian.
                    </td>
                  </tr>
                ) : (
                  visibleItems
                    .slice((stoPage - 1) * STO_PAGE_SIZE, stoPage * STO_PAGE_SIZE)
                    .map((it) => {
                    const m = computeStoRowMetrics(it);
                    return (
                      <tr key={it.productId} className="hover:bg-[#FAF8F2]/60 transition-colors">
                        <td className="py-3 px-4">
                          <button
                            type="button"
                            onClick={() => handleOpenProductDetail(it)}
                            className="text-left text-[12.5px] font-medium text-[#18221D] hover:text-[#165239] hover:underline cursor-pointer"
                          >
                            {it.productName}
                          </button>
                          <div className="text-[11px] text-[#7A867E]">
                            <span className="font-mono">{it.sku}</span> · {it.supplierName}
                          </div>
                        </td>
                        <td className="py-3 px-4 tabular-nums">{m.qtyIn}</td>
                        <td className="py-3 px-4 tabular-nums font-medium">{m.stokAkhir}</td>
                        <td className="py-3 px-4 font-medium text-[#165239] tabular-nums">{m.qtyOut}</td>
                        <td className="py-3 px-4 font-medium text-[#18221D] tabular-nums">
                          {formatCurrencyIDR(m.qtyOut * it.hpp)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          {isAdmin ? (
                            <button
                              type="button"
                              onClick={() => setPendingStoItem(it)}
                              className="px-3 py-1.5 rounded-lg bg-[#165239] hover:bg-[#11402c] text-white text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>{it.isStoRecorded ? 'Update STO' : 'Proses STO'}</span>
                            </button>
                          ) : (
                            <span className="text-[11px] font-medium text-[#15803D]">
                              {it.isStoRecorded ? 'Tercatat' : 'Monitoring'}
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            <TablePagination
              totalItems={visibleItems.length}
              page={stoPage}
              pageSize={STO_PAGE_SIZE}
              onPageChange={setStoPage}
              itemLabel="SKU STO"
            />
          </div>
        )}

      </div>

      {/* Section Terpisah: Laporan & Mutasi STO + Riwayat STO (Untuk Cek & Manajemen) */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] shadow-2xs overflow-hidden">
        <div className="px-4 py-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EBDC]">
          <div className="inline-flex flex-wrap gap-1 bg-[#FAF7EE] p-1 rounded-xl border border-[#EAE4D3]">
            {[
              { id: 'MUTASI' as const, label: 'Laporan & Mutasi STO' },
              { id: 'HISTORY' as const, label: `Riwayat STO (${visibleHistory.length})` },
            ].map((rt) => (
              <button
                key={rt.id}
                type="button"
                onClick={() => setReportTab(rt.id)}
                className={`px-3.5 py-1.5 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                  reportTab === rt.id ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
                }`}
              >
                {rt.label}
              </button>
            ))}
          </div>

          <span className="text-[12px] font-normal text-[#7A867E] tabular-nums">
            {reportTab === 'HISTORY' ? `${visibleHistory.length} riwayat` : `${visibleItems.length} SKU laporan`}
          </span>
        </div>

        {reportTab === 'MUTASI' && (
          <StoLaporanMutasiTable
            items={visibleItems}
            isAdmin={isAdmin}
            getItemStatus={getItemActiveStatus}
            onToggleStatus={handleToggleItemStatus}
            onOpenProductDetail={handleOpenProductDetail}
            onTriggerSto={(it) => setPendingStoItem(it)}
          />
        )}

        {reportTab === 'HISTORY' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12.5px]">
              <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11.5px] text-[#526058]">
                <tr>
                  <th className="py-3 px-4 font-medium">Waktu</th>
                  <th className="py-3 px-4 font-medium">Produk</th>
                  <th className="py-3 px-4 font-medium">Masuk</th>
                  <th className="py-3 px-4 font-medium">Terjual</th>
                  <th className="py-3 px-4 font-medium">Sisa</th>
                  <th className="py-3 px-4 font-medium">Settlement</th>
                  <th className="py-3 px-4 font-medium">Status Sisa (KK-BR-007)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBDC]">
                {visibleHistory.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 px-4 text-center text-[12.5px] text-[#7A867E]">
                      Tidak ada riwayat STO yang cocok dengan pencarian.
                    </td>
                  </tr>
                ) : (
                  visibleHistory
                    .slice((historyPage - 1) * STO_PAGE_SIZE, historyPage * STO_PAGE_SIZE)
                    .map((h) => {
                    const isPickedUp = h.handoverStatus === 'SUDAH_DIAMBIL' || h.physicalRemaining === 0;
                    return (
                      <tr key={h.id} className="hover:bg-[#FAF8F2]/60 transition-colors">
                        <td className="py-3 px-4 text-[#526058]">{h.date} · {h.recordedAt}</td>
                        <td className="py-3 px-4 font-medium text-[#18221D]">{h.productName}</td>
                        <td className="py-3 px-4 tabular-nums">{h.qtyIncoming}</td>
                        <td className="py-3 px-4 font-medium text-[#165239] tabular-nums">{h.soldQty}</td>
                        <td className="py-3 px-4 tabular-nums">{h.physicalRemaining}</td>
                        <td className="py-3 px-4 font-medium text-[#18221D] tabular-nums">{formatCurrencyIDR(h.supplierSettlement)}</td>
                        <td className="py-3 px-4">
                          {isPickedUp ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#EAF4EE] text-[#15803D] text-[11px] font-medium">
                              Sudah Diambil{h.supplierConfirmedAt ? ` · ${h.supplierConfirmedAt}` : ''}
                            </span>
                          ) : (isAdmin || isSupplier) ? (
                            <button
                              type="button"
                              onClick={() => handleConfirmHandover(h.id)}
                              className="px-2.5 py-1 rounded-lg bg-[#FEF9EA] hover:bg-[#FDF0C8] border border-[#F5E0A3] text-[#B45309] text-[11px] font-medium cursor-pointer"
                            >
                              Konfirmasi Ambil Sisa
                            </button>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#FEF3C7] text-[#B45309] text-[11px] font-medium">
                              Belum Diambil
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
            <TablePagination
              totalItems={visibleHistory.length}
              page={historyPage}
              pageSize={STO_PAGE_SIZE}
              onPageChange={setHistoryPage}
              itemLabel="riwayat STO"
            />
          </div>
        )}

        <div className="px-4 py-2.5 sm:px-5 border-t border-[#F0EBDC] bg-[#F7FBF8] text-[11.5px] text-[#165239] flex flex-wrap items-center justify-between gap-2">
          <span>
            Laporan berjalan periode: <strong className="font-semibold">{runningPeriodLabel}</strong> (terakumulasi otomatis setiap pencatatan STO)
          </span>
          <span className="text-[#7A867E]">Export Excel mengikuti bulan terpilih ({exportMonth})</span>
        </div>
      </div>

      <StoProcessModal
        isOpen={Boolean(pendingStoItem)}
        item={pendingStoItem}
        activeDay={activeDay}
        defaultPicName={activeDailySheet.picName || currentUser.name}
        initialEntry={
          pendingStoItem
            ? (activeDailySheet.entries[pendingStoItem.productId] ?? buildDefaultEntryFromItem(pendingStoItem))
            : null
        }
        initialAktualBukuA={activeDailySheet.aktualBukuA}
        initialAktualBukuB={activeDailySheet.aktualBukuB}
        onClose={() => setPendingStoItem(null)}
        onSubmit={handleProcessModalSubmit}
      />

      {isImportKasirOpen && (
        <ModalPortal>
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
            onClick={() => setIsImportKasirOpen(false)}
            role="dialog"
            aria-modal="true"
            aria-label="Import Penjualan Kasir Offline"
          >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#EAE4D3] p-5 sm:p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#F0EBDC]">
              <div>
                <h3 className="text-base font-semibold text-[#18221D]">
                  Import Penjualan Kasir Offline
                </h3>
                <p className="text-[11.5px] text-[#7A867E]">
                  Unggah laporan penjualan kasir fisik untuk rekonsiliasi otomatis sisa stok STO.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsImportKasirOpen(false)}
                aria-label="Tutup modal import penjualan kasir"
                className="p-1.5 rounded-lg hover:bg-[#FAF7EE] cursor-pointer text-[#526058]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <StoKasirImportPanel
              items={items}
              onApplyKasirSales={(salesMap, batchLabel) => {
                handleApplyKasirSales(salesMap, batchLabel);
                setIsImportKasirOpen(false);
              }}
            />
          </div>
          </div>
        </ModalPortal>
      )}

      <StoStockEntryModal
        isOpen={isAddStockOpen}
        onClose={() => setIsAddStockOpen(false)}
        catalogProducts={[...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS]}
        existingStoItems={items}
        onSaveStockEntry={({ product, stockGudang, stockEtalase, stockOnline, satuan, mode }) => {
          const existingIdx = items.findIndex(
            (s) =>
              s.productId === product.id ||
              s.productName.toLowerCase() === product.name.toLowerCase()
          );

          let nextItems: StoStockItem[];
          if (existingIdx >= 0) {
            nextItems = items.map((s, idx) => {
              if (idx !== existingIdx) return s;
              const nextGudang = mode === 'ADD' ? (s.stockGudang ?? 0) + stockGudang : stockGudang;
              const nextEtalase = mode === 'ADD' ? s.stockEtalase + stockEtalase : stockEtalase;
              const nextOnline = mode === 'ADD' ? s.stockIchibasai + stockOnline : stockOnline;
              const nextTotal = nextGudang + nextEtalase + nextOnline;
              return {
                ...s,
                stockGudang: nextGudang,
                stockEtalase: nextEtalase,
                stockIchibasai: nextOnline,
                satuan,
                qtyIncoming: nextTotal,
                physicalRemaining:
                  mode === 'ADD'
                    ? s.physicalRemaining + stockGudang + stockEtalase + stockOnline
                    : nextTotal,
                isStoRecorded: false,
              };
            });
          } else {
            const total = stockGudang + stockEtalase + stockOnline;
            const prodType = (product.productType as StoStockItem['productType']) || 'Makanan Basah';
            const newSto: StoStockItem = {
              productId: product.id,
              sku: `SKU-${product.id.toUpperCase()}`,
              productName: product.name,
              supplierName: product.supplier || 'Toko Fisik KOPKARSAI',
              sourceType: product.supplier?.toLowerCase().includes('toko') ? 'TOKO_FISIK' : 'SUPPLIER_ACC',
              unit: product.unit,
              productType: prodType,
              image: product.image,
              isPerishable: prodType === 'Makanan Basah' || prodType === 'Minuman',
              hpp: Math.round(product.price * 0.8),
              originalPrice: product.originalPrice,
              sellingPrice: product.price,
              qtyIncoming: total,
              satuan,
              stockGudang,
              stockEtalase,
              stockIchibasai: stockOnline,
              soldKasirOffline: 0,
              soldOnline: 0,
              physicalRemaining: total,
              isStoRecorded: false,
              isRemainderReturned: false,
            };
            nextItems = [newSto, ...items];
          }

          setItems(nextItems);
          saveStoItems(nextItems);
          logAdminChange({
            scope: 'sto',
            actorName: currentUser.name,
            actorRole: currentUser.roleLabel,
            action: mode === 'ADD' ? 'Tambah Stok Masuk' : 'Set Ulang Alokasi Stok',
            target: product.name,
            detail: `Gudang: ${stockGudang} · Fisik: ${stockEtalase} · Online: ${stockOnline} ${satuan} (Mode: ${mode === 'ADD' ? 'Tambah' : 'Ganti'})`,
          });
          notify(
            `Stok ${product.name} (${mode === 'ADD' ? '+' : '='}${stockGudang + stockEtalase + stockOnline} ${satuan}) berhasil disimpan ke STO.`
          );
        }}
      />

      <PageChangeLogCard scope="sto" />
    </div>
  );
};
