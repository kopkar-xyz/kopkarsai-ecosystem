import React from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Download,
  UserCheck,
} from 'lucide-react';
import type { StoStockItem } from '../data/stoData';
import {
  buildDefaultEntryFromItem,
  computeDailyRowMetrics,
  computeDailySheetSummary,
  type StoDailyEntry,
  type StoDailySheet,
} from '../data/stoDailyData';
import { formatCurrencyIDR } from '../../../lib/utils';

interface StoDailyProcessPanelProps {
  items: StoStockItem[];
  activeDay: number;
  savedDays: number[];
  sheet: StoDailySheet;
  isAdmin: boolean;
  highlightedProductId?: string | null;
  onSelectDay: (day: number) => void;
  onUpdateSheetMeta: (patch: Partial<Pick<StoDailySheet, 'picName' | 'aktualBukuA' | 'aktualBukuB'>>) => void;
  onUpdateEntry: (productId: string, patch: Partial<StoDailyEntry>) => void;
  onSaveAndApplySheet: () => void;
  onExportWorkbook: () => void;
  onOpenProductDetail: (item: StoStockItem) => void;
}

export const StoDailyProcessPanel: React.FC<StoDailyProcessPanelProps> = ({
  items,
  activeDay,
  savedDays,
  sheet,
  isAdmin,
  highlightedProductId,
  onSelectDay,
  onUpdateSheetMeta,
  onUpdateEntry,
  onSaveAndApplySheet,
  onExportWorkbook,
  onOpenProductDetail,
}) => {
  const summary = computeDailySheetSummary(items, sheet);
  const diffTone =
    summary.selisih === 0
      ? 'text-[#15803D]'
      : summary.selisih > 0
        ? 'text-[#165239]'
        : 'text-[#B91C1C]';

  return (
    <div className="divide-y divide-[#EAE4D3]">
      {/* 1. Header Kontrol Harian (Tanggal, PIC, Aktual Buku A/B, Aksi) */}
      <div className="p-4 sm:p-5 bg-[#FAF8F2]/60 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-[14px] font-medium text-[#18221D]">
                Proses Input STO Harian — Shift A &amp; Shift B (Hari ke-{activeDay})
              </h3>
              {sheet.savedAt && (
                <span className="px-2 py-0.5 rounded-lg bg-[#EAF4EE] border border-[#B7DFC7] text-[10.5px] font-medium text-[#15803D]">
                  Tersimpan
                </span>
              )}
            </div>
            <p className="text-[11.5px] text-[#7A867E] mt-0.5">
              Input Stok Awal, In &amp; Sisa Stock Shift A/B. Out, Penjualan, Laba, Selisih Kas, dan Laporan Mutasi terhitung otomatis.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportWorkbook}
              className="h-9 px-3.5 rounded-xl bg-white hover:bg-[#FAF7EE] border border-[#EAE4D3] text-[12px] font-medium text-[#18221D] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#165239]" />
              <span>Export Excel (Laporan + Harian)</span>
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={onSaveAndApplySheet}
                className="h-9 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Simpan &amp; Terapkan ke Laporan STO</span>
              </button>
            )}
          </div>
        </div>

        {/* Form Controls: Tanggal 1-31, Nama PIC, Aktual Buku Shift A & B */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-medium text-[#526058] mb-1">
              Tanggal / Sheet Hari Ke-
            </label>
            <select
              value={activeDay}
              onChange={(e) => onSelectDay(Number(e.target.value))}
              className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-white text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239] cursor-pointer"
            >
              {Array.from({ length: 31 }, (_, i) => i + 1).map((day) => (
                <option key={day} value={day}>
                  Hari ke-{day} {savedDays.includes(day) ? '(Ada Data)' : ''}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#526058] mb-1">
              Nama PIC STO
            </label>
            <div className="relative">
              <UserCheck className="w-3.5 h-3.5 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                disabled={!isAdmin}
                value={sheet.picName}
                onChange={(e) => onUpdateSheetMeta({ picName: e.target.value })}
                placeholder="Nama petugas STO"
                className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#EAE4D3] bg-white text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#526058] mb-1">
              Aktual Buku Shift A (Rp)
            </label>
            <input
              type="number"
              min={0}
              disabled={!isAdmin}
              value={sheet.aktualBukuA}
              onChange={(e) => onUpdateSheetMeta({ aktualBukuA: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-white text-[12.5px] text-[#18221D] tabular-nums focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
            />
          </div>

          <div>
            <label className="block text-[11px] font-medium text-[#526058] mb-1">
              Aktual Buku Shift B (Rp)
            </label>
            <input
              type="number"
              min={0}
              disabled={!isAdmin}
              value={sheet.aktualBukuB}
              onChange={(e) => onUpdateSheetMeta({ aktualBukuB: Math.max(0, Number(e.target.value) || 0) })}
              className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-white text-[12.5px] text-[#18221D] tabular-nums focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
            />
          </div>
        </div>

        {/* 4 Summary Cards matching Excel Sheet '1' top summary */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="bg-white rounded-xl border border-[#EAE4D3] px-3.5 py-2.5">
            <div className="text-[11px] text-[#7A867E]">Total Uang Terkumpul (Sistem)</div>
            <div className="text-[16px] font-medium text-[#18221D] tabular-nums mt-0.5">
              {formatCurrencyIDR(summary.totalUangTerkumpul)}
            </div>
            <div className="text-[10.5px] text-[#7A867E] mt-0.5 tabular-nums">
              Shift A: {formatCurrencyIDR(summary.totalPenjualanA)} · Shift B: {formatCurrencyIDR(summary.totalPenjualanB)}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#EAE4D3] px-3.5 py-2.5">
            <div className="text-[11px] text-[#7A867E]">Aktual Buku (Setoran Kasir)</div>
            <div className="text-[16px] font-medium text-[#165239] tabular-nums mt-0.5">
              {formatCurrencyIDR(summary.aktualBuku)}
            </div>
            <div className="text-[10.5px] text-[#7A867E] mt-0.5 tabular-nums">
              Shift A: {formatCurrencyIDR(sheet.aktualBukuA)} · Shift B: {formatCurrencyIDR(sheet.aktualBukuB)}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#EAE4D3] px-3.5 py-2.5">
            <div className="text-[11px] text-[#7A867E]">Selisih (Aktual - Terkumpul)</div>
            <div className={`text-[16px] font-medium tabular-nums mt-0.5 ${diffTone}`}>
              {summary.selisih >= 0 ? '+' : ''}
              {formatCurrencyIDR(summary.selisih)}
            </div>
            <div className="text-[10.5px] text-[#7A867E] mt-0.5 tabular-nums">
              Minus Kas: {formatCurrencyIDR(summary.minusKas)}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#EAE4D3] px-3.5 py-2.5">
            <div className="text-[11px] text-[#7A867E]">Keuntungan Bersih &amp; Modal</div>
            <div className="text-[16px] font-medium text-[#15803D] tabular-nums mt-0.5">
              {formatCurrencyIDR(summary.keuntunganBersih)}
            </div>
            <div className="text-[10.5px] text-[#7A867E] mt-0.5 tabular-nums">
              Modal: {formatCurrencyIDR(summary.modal)}
            </div>
          </div>
        </div>
      </div>

      {/* 2. Daily STO Shift A & B Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left text-[11.5px]">
          <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[10.5px] text-[#526058] whitespace-nowrap">
            <tr>
              <th rowSpan={2} className="py-2.5 px-2.5 font-medium text-center border-r border-[#EAE4D3]">No</th>
              <th rowSpan={2} className="py-2.5 px-3 font-medium border-r border-[#EAE4D3]">Produk &amp; Kode</th>
              <th rowSpan={2} className="py-2.5 px-2.5 font-medium border-r border-[#EAE4D3]">Harga / Beli</th>
              <th rowSpan={2} className="py-2.5 px-2.5 font-medium text-center border-r border-[#EAE4D3]">Stok Awal</th>
              <th colSpan={5} className="py-1.5 px-2 font-medium text-center bg-[#EAF4EE]/70 text-[#165239] border-b border-r border-[#D6E8DC]">
                Shift A
              </th>
              <th colSpan={5} className="py-1.5 px-2 font-medium text-center bg-[#FDF8EC] text-[#B45309] border-b border-r border-[#EDE2C2]">
                Shift B
              </th>
              <th colSpan={4} className="py-1.5 px-2 font-medium text-center bg-[#FAF8F2] text-[#18221D] border-b border-[#EAE4D3]">
                Total Harian
              </th>
            </tr>
            <tr>
              <th className="py-2 px-2 font-medium text-center bg-[#EAF4EE]/40 text-[#15803D]">In</th>
              <th className="py-2 px-2 font-medium text-center bg-[#EAF4EE]/40 text-[#18221D]">Stock</th>
              <th className="py-2 px-2 font-medium text-right bg-[#EAF4EE]/40 text-[#B91C1C]">Out</th>
              <th className="py-2 px-2 font-medium text-right bg-[#EAF4EE]/40">Penjualan</th>
              <th className="py-2 px-2 font-medium text-right bg-[#EAF4EE]/40 border-r border-[#D6E8DC]">Laba</th>

              <th className="py-2 px-2 font-medium text-center bg-[#FDF8EC]/60 text-[#15803D]">In</th>
              <th className="py-2 px-2 font-medium text-center bg-[#FDF8EC]/60 text-[#18221D]">Stock</th>
              <th className="py-2 px-2 font-medium text-right bg-[#FDF8EC]/60 text-[#B91C1C]">Out</th>
              <th className="py-2 px-2 font-medium text-right bg-[#FDF8EC]/60">Penjualan</th>
              <th className="py-2 px-2 font-medium text-right bg-[#FDF8EC]/60 border-r border-[#EDE2C2]">Laba</th>

              <th className="py-2 px-2 font-medium text-right text-[#15803D]">In</th>
              <th className="py-2 px-2 font-medium text-right text-[#B91C1C]">Out</th>
              <th className="py-2 px-2 font-medium text-right">Penjualan</th>
              <th className="py-2 px-2.5 font-medium text-right">Laba (%)</th>
            </tr>
          </thead>

          <tbody className="divide-y divide-[#F0EBDC]">
            {items.map((item, idx) => {
              const entry = sheet.entries[item.productId] ?? buildDefaultEntryFromItem(item);
              const m = computeDailyRowMetrics(item, entry);
              const isHighlighted = highlightedProductId === item.productId;

              return (
                <tr
                  key={item.productId}
                  className={isHighlighted ? 'bg-[#EAF4EE]/45' : 'hover:bg-[#FAF8F2]/60 transition-colors'}
                >
                  <td className="py-2.5 px-2.5 text-center text-[#7A867E] tabular-nums border-r border-[#F0EBDC]">
                    {idx + 1}
                  </td>
                  <td className="py-2.5 px-3 min-w-[180px] border-r border-[#F0EBDC]">
                    <button
                      type="button"
                      onClick={() => onOpenProductDetail(item)}
                      className="text-left font-medium text-[#18221D] hover:text-[#165239] hover:underline cursor-pointer"
                    >
                      {item.productName}
                    </button>
                    <div className="text-[10.5px] text-[#7A867E]">
                      <span className="font-mono">{item.sku}</span> · {item.supplierName}
                    </div>
                  </td>
                  <td className="py-2.5 px-2.5 whitespace-nowrap border-r border-[#F0EBDC]">
                    <div className="font-medium text-[#165239] tabular-nums">
                      {formatCurrencyIDR(item.sellingPrice)}
                    </div>
                    <div className="text-[10.5px] text-[#7A867E] tabular-nums">
                      Beli: {formatCurrencyIDR(item.hpp)}
                    </div>
                  </td>
                  <td className="py-2.5 px-2 text-center border-r border-[#F0EBDC]">
                    <input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={entry.stokAwal}
                      onChange={(e) =>
                        onUpdateEntry(item.productId, { stokAwal: Math.max(0, Number(e.target.value) || 0) })
                      }
                      aria-label={`Stok awal ${item.productName}`}
                      className="w-14 h-7 px-1.5 text-center rounded-lg border border-[#EAE4D3] bg-white text-[11.5px] tabular-nums focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
                    />
                  </td>

                  {/* Shift A */}
                  <td className="py-2.5 px-1.5 text-center bg-[#EAF4EE]/15">
                    <input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={entry.inA}
                      onChange={(e) =>
                        onUpdateEntry(item.productId, { inA: Math.max(0, Number(e.target.value) || 0) })
                      }
                      aria-label={`In Shift A ${item.productName}`}
                      className="w-14 h-7 px-1.5 text-center rounded-lg border border-[#C6E2D0] bg-white text-[11.5px] text-[#15803D] font-medium tabular-nums focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
                    />
                  </td>
                  <td className="py-2.5 px-1.5 text-center bg-[#EAF4EE]/15">
                    <input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={entry.stockA}
                      onChange={(e) =>
                        onUpdateEntry(item.productId, { stockA: Math.max(0, Number(e.target.value) || 0) })
                      }
                      aria-label={`Stock Shift A ${item.productName}`}
                      className="w-14 h-7 px-1.5 text-center rounded-lg border border-[#EAE4D3] bg-white text-[11.5px] font-medium tabular-nums focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
                    />
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums font-medium text-[#B91C1C] bg-[#EAF4EE]/15">
                    {m.outA}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums text-[#18221D] bg-[#EAF4EE]/15 whitespace-nowrap">
                    {formatCurrencyIDR(m.penjualanA)}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums text-[#15803D] bg-[#EAF4EE]/15 border-r border-[#E4EFE8] whitespace-nowrap">
                    {formatCurrencyIDR(m.labaA)}
                  </td>

                  {/* Shift B */}
                  <td className="py-2.5 px-1.5 text-center bg-[#FDF8EC]/25">
                    <input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={entry.inB}
                      onChange={(e) =>
                        onUpdateEntry(item.productId, { inB: Math.max(0, Number(e.target.value) || 0) })
                      }
                      aria-label={`In Shift B ${item.productName}`}
                      className="w-14 h-7 px-1.5 text-center rounded-lg border border-[#E5D3A3] bg-white text-[11.5px] text-[#15803D] font-medium tabular-nums focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
                    />
                  </td>
                  <td className="py-2.5 px-1.5 text-center bg-[#FDF8EC]/25">
                    <input
                      type="number"
                      min={0}
                      disabled={!isAdmin}
                      value={entry.stockB}
                      onChange={(e) =>
                        onUpdateEntry(item.productId, { stockB: Math.max(0, Number(e.target.value) || 0) })
                      }
                      aria-label={`Stock Shift B ${item.productName}`}
                      className="w-14 h-7 px-1.5 text-center rounded-lg border border-[#EAE4D3] bg-white text-[11.5px] font-medium tabular-nums focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
                    />
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums font-medium text-[#B91C1C] bg-[#FDF8EC]/25">
                    {m.outB}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums text-[#18221D] bg-[#FDF8EC]/25 whitespace-nowrap">
                    {formatCurrencyIDR(m.penjualanB)}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums text-[#15803D] bg-[#FDF8EC]/25 border-r border-[#F0E7CE] whitespace-nowrap">
                    {formatCurrencyIDR(m.labaB)}
                  </td>

                  {/* Total Harian */}
                  <td className="py-2.5 px-2 text-right tabular-nums font-medium text-[#15803D]">
                    {m.totalIn}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums font-medium text-[#B91C1C]">
                    {m.totalOut}
                  </td>
                  <td className="py-2.5 px-2 text-right tabular-nums font-medium text-[#18221D] whitespace-nowrap">
                    {formatCurrencyIDR(m.totalPenjualan)}
                  </td>
                  <td className="py-2.5 px-2.5 text-right tabular-nums whitespace-nowrap">
                    <div className="font-medium text-[#15803D]">{formatCurrencyIDR(m.totalLaba)}</div>
                    <div className="text-[10px] text-[#7A867E]">{m.persentase}%</div>
                  </td>
                </tr>
              );
            })}
          </tbody>

          <tfoot className="bg-[#FAF8F2] border-t-2 border-[#EAE4D3] text-[11.5px] font-medium text-[#18221D]">
            <tr>
              <td colSpan={4} className="py-3 px-3 border-r border-[#EAE4D3]">
                TOTAL HARIAN (HARI KE-{activeDay})
              </td>
              <td className="py-3 px-2 text-center tabular-nums text-[#15803D]">{summary.totalInA}</td>
              <td className="py-3 px-2 text-center tabular-nums">{summary.totalStockA}</td>
              <td className="py-3 px-2 text-right tabular-nums text-[#B91C1C]">{summary.totalOutA}</td>
              <td className="py-3 px-2 text-right tabular-nums whitespace-nowrap">
                {formatCurrencyIDR(summary.totalPenjualanA)}
              </td>
              <td className="py-3 px-2 text-right tabular-nums text-[#15803D] border-r border-[#EAE4D3] whitespace-nowrap">
                {formatCurrencyIDR(summary.totalLabaA)}
              </td>
              <td className="py-3 px-2 text-center tabular-nums text-[#15803D]">{summary.totalInB}</td>
              <td className="py-3 px-2 text-center tabular-nums">{summary.totalStockB}</td>
              <td className="py-3 px-2 text-right tabular-nums text-[#B91C1C]">{summary.totalOutB}</td>
              <td className="py-3 px-2 text-right tabular-nums whitespace-nowrap">
                {formatCurrencyIDR(summary.totalPenjualanB)}
              </td>
              <td className="py-3 px-2 text-right tabular-nums text-[#15803D] border-r border-[#EAE4D3] whitespace-nowrap">
                {formatCurrencyIDR(summary.totalLabaB)}
              </td>
              <td className="py-3 px-2 text-right tabular-nums text-[#15803D]">{summary.totalIn}</td>
              <td className="py-3 px-2 text-right tabular-nums text-[#B91C1C]">{summary.totalOut}</td>
              <td className="py-3 px-2 text-right tabular-nums whitespace-nowrap">
                {formatCurrencyIDR(summary.totalUangTerkumpul)}
              </td>
              <td className="py-3 px-2.5 text-right tabular-nums text-[#15803D] whitespace-nowrap">
                {formatCurrencyIDR(summary.totalLaba)}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>

      {sheet.savedAt && (
        <div className="px-4 py-2.5 bg-[#EAF4EE]/40 text-[11px] text-[#165239] flex items-center gap-1.5">
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
          <span>Terakhir disimpan &amp; disinkronkan ke Laporan STO pada {sheet.savedAt} oleh {sheet.picName}.</span>
        </div>
      )}
    </div>
  );
};
