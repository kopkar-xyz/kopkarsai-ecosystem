import React, { useEffect, useState } from 'react';
import { ModalPortal } from '../../../components/ui/ModalPortal';
import { AlertTriangle, CheckCircle2, ClipboardCheck, X } from 'lucide-react';
import type { StoStockItem } from '../data/stoData';
import {
  buildDefaultEntryFromItem,
  computeDailyRowMetrics,
  type StoDailyEntry,
} from '../data/stoDailyData';
import { formatCurrencyIDR } from '../../../lib/utils';

interface StoProcessModalProps {
  isOpen: boolean;
  item: StoStockItem | null;
  activeDay: number;
  defaultPicName: string;
  initialEntry: StoDailyEntry | null;
  initialAktualBukuA: number;
  initialAktualBukuB: number;
  onClose: () => void;
  onSubmit: (payload: {
    dayNumber: number;
    picName: string;
    entry: StoDailyEntry;
    aktualBukuA: number;
    aktualBukuB: number;
    reason: string;
  }) => void;
}

export const StoProcessModal: React.FC<StoProcessModalProps> = ({
  isOpen,
  item,
  activeDay,
  defaultPicName,
  initialEntry,
  initialAktualBukuA,
  initialAktualBukuB,
  onClose,
  onSubmit,
}) => {
  const [dayNumber, setDayNumber] = useState(activeDay);
  const [picName, setPicName] = useState(defaultPicName);
  const [stokAwal, setStokAwal] = useState(0);
  const [inA, setInA] = useState(0);
  const [stockA, setStockA] = useState(0);
  const [inB, setInB] = useState(0);
  const [stockB, setStockB] = useState(0);
  const [aktualBukuA, setAktualBukuA] = useState(initialAktualBukuA);
  const [aktualBukuB, setAktualBukuB] = useState(initialAktualBukuB);
  const [reason, setReason] = useState('STO Harian Normal');

  useEffect(() => {
    if (!isOpen || !item) return;
    const base = initialEntry ?? buildDefaultEntryFromItem(item);
    setDayNumber(activeDay);
    setPicName(defaultPicName);
    setStokAwal(base.stokAwal);
    setInA(base.inA);
    setStockA(base.stockA);
    setInB(base.inB);
    setStockB(base.stockB);
    setAktualBukuA(initialAktualBukuA);
    setAktualBukuB(initialAktualBukuB);
    setReason('STO Harian Normal');
  }, [isOpen, item, activeDay, defaultPicName, initialEntry, initialAktualBukuA, initialAktualBukuB]);

  if (!isOpen || !item) return null;

  const draftEntry: StoDailyEntry = {
    productId: item.productId,
    stokAwal,
    inA,
    stockA,
    inB,
    stockB,
  };
  const m = computeDailyRowMetrics(item, draftEntry);
  const totalAktualBuku = aktualBukuA + aktualBukuB;
  const selisihKas = totalAktualBuku - m.totalPenjualan;
  const keuntunganBersih = m.totalLaba + selisihKas;
  const satuan =
    item.satuan ??
    (item.productType === 'Minuman' ? 'BTL' : item.productType === 'Sembako' ? 'PAK' : 'PCS');

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 bg-[#18221D]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl border border-[#EAE4D3] shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EAE4D3] bg-[#FAF8F2] flex items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-[15.5px] font-medium text-[#18221D]">
                Proses STO Harian — {item.productName}
              </h3>
              <span className="px-2 py-0.5 rounded-md bg-[#EAF4EE] border border-[#B7DFC7] text-[10.5px] font-mono text-[#165239]">
                {item.sku}
              </span>
            </div>
            <p className="text-[11.5px] text-[#7A867E] mt-0.5">
              {item.supplierName} · {item.productType} ({satuan}) · Harga Jual{' '}
              <span className="font-medium text-[#165239]">{formatCurrencyIDR(item.sellingPrice)}</span> · Beli{' '}
              <span className="font-medium text-[#18221D]">{formatCurrencyIDR(item.hpp)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal proses STO"
            className="p-1.5 rounded-lg hover:bg-[#EAE4D3]/60 text-[#526058] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {item.isPerishable && (
            <div className="p-3 rounded-xl bg-[#FEF9EA] border border-[#F5E0A3] text-[11.5px] text-[#7A5908] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#B45309]" />
              <span>
                <strong>KK-BR-007 (Makanan Basah):</strong> Sisa fisik akhir hari akan dicatat sebagai retur/ambil sisa agar tidak menginap di etalase.
              </span>
            </div>
          )}

          {/* Periode, PIC, Stok Awal */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-1">
                Tanggal / Hari Ke-
              </label>
              <select
                value={dayNumber}
                onChange={(e) => setDayNumber(Number(e.target.value))}
                className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239]"
              >
                {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                  <option key={d} value={d}>
                    Hari ke-{d}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-1">
                Nama PIC STO
              </label>
              <input
                type="text"
                value={picName}
                onChange={(e) => setPicName(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-1">
                Stok Awal ({satuan})
              </label>
              <input
                type="number"
                min={0}
                value={stokAwal}
                onChange={(e) => setStokAwal(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] font-medium text-[#18221D] tabular-nums focus:outline-none focus:border-[#165239]"
              />
            </div>
          </div>

          {/* Shift A & Shift B side-by-side */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Shift A */}
            <div className="rounded-xl border border-[#C6E2D0] bg-[#EAF4EE]/30 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#165239]">Shift A</span>
                <span className="text-[11px] text-[#526058] tabular-nums">
                  Out: <strong className="text-[#B91C1C]">{m.outA}</strong> {satuan}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#526058] mb-1">In (Masuk A)</label>
                  <input
                    type="number"
                    min={0}
                    value={inA}
                    onChange={(e) => setInA(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#C6E2D0] bg-white text-[12.5px] font-medium text-[#15803D] tabular-nums focus:outline-none focus:border-[#165239]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#526058] mb-1">Stock (Sisa A)</label>
                  <input
                    type="number"
                    min={0}
                    value={stockA}
                    onChange={(e) => setStockA(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#EAE4D3] bg-white text-[12.5px] font-medium text-[#18221D] tabular-nums focus:outline-none focus:border-[#165239]"
                  />
                </div>
              </div>
              <div className="pt-2 border-t border-[#D6E8DC] flex items-center justify-between text-[11.5px] tabular-nums">
                <span className="text-[#526058]">Penjualan: {formatCurrencyIDR(m.penjualanA)}</span>
                <span className="font-medium text-[#15803D]">Laba: {formatCurrencyIDR(m.labaA)}</span>
              </div>
            </div>

            {/* Shift B */}
            <div className="rounded-xl border border-[#EDE2C2] bg-[#FDF8EC]/60 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[12.5px] font-medium text-[#B45309]">Shift B</span>
                <span className="text-[11px] text-[#526058] tabular-nums">
                  Out: <strong className="text-[#B91C1C]">{m.outB}</strong> {satuan}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-[#526058] mb-1">In (Masuk B)</label>
                  <input
                    type="number"
                    min={0}
                    value={inB}
                    onChange={(e) => setInB(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#E5D3A3] bg-white text-[12.5px] font-medium text-[#15803D] tabular-nums focus:outline-none focus:border-[#165239]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-[#526058] mb-1">Stock (Sisa B)</label>
                  <input
                    type="number"
                    min={0}
                    value={stockB}
                    onChange={(e) => setStockB(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full h-9 px-2.5 rounded-xl border border-[#EAE4D3] bg-white text-[12.5px] font-medium text-[#18221D] tabular-nums focus:outline-none focus:border-[#165239]"
                  />
                </div>
              </div>
              <div className="pt-2 border-t border-[#EDE2C2] flex items-center justify-between text-[11.5px] tabular-nums">
                <span className="text-[#526058]">Penjualan: {formatCurrencyIDR(m.penjualanB)}</span>
                <span className="font-medium text-[#15803D]">Laba: {formatCurrencyIDR(m.labaB)}</span>
              </div>
            </div>
          </div>

          {/* Kasir / Aktual Buku & Alasan */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-1">
                Aktual Buku Shift A (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={aktualBukuA}
                onChange={(e) => setAktualBukuA(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] tabular-nums focus:outline-none focus:border-[#165239]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-1">
                Aktual Buku Shift B (Rp)
              </label>
              <input
                type="number"
                min={0}
                value={aktualBukuB}
                onChange={(e) => setAktualBukuB(Math.max(0, Number(e.target.value) || 0))}
                className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] tabular-nums focus:outline-none focus:border-[#165239]"
              />
            </div>
            <div>
              <label className="block text-[11px] font-medium text-[#526058] mb-1">
                Alasan Selisih / Catatan STO
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px] text-[#526058] focus:outline-none focus:border-[#165239]"
              >
                <option value="STO Harian Normal">STO Harian Normal</option>
                <option value="Rusak / Kedaluwarsa">Rusak / Kedaluwarsa</option>
                <option value="Selisih Hitung Fisik">Selisih Hitung Fisik</option>
                <option value="Retur ke Supplier">Retur ke Supplier</option>
              </select>
            </div>
          </div>

          {/* Live Summary */}
          <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] p-3.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11.5px]">
            <div>
              <div className="text-[#7A867E]">Total IN / OUT</div>
              <div className="font-medium text-[#18221D] tabular-nums mt-0.5">
                <span className="text-[#15803D]">+{m.totalIn}</span> /{' '}
                <span className="text-[#B91C1C]">-{m.totalOut}</span> {satuan}
              </div>
            </div>
            <div>
              <div className="text-[#7A867E]">Total Penjualan</div>
              <div className="font-medium text-[#18221D] tabular-nums mt-0.5">
                {formatCurrencyIDR(m.totalPenjualan)}
              </div>
            </div>
            <div>
              <div className="text-[#7A867E]">Laba ({m.persentase}%)</div>
              <div className="font-medium text-[#15803D] tabular-nums mt-0.5">
                {formatCurrencyIDR(m.totalLaba)}
              </div>
            </div>
            <div>
              <div className="text-[#7A867E]">Selisih Kas / Bersih</div>
              <div className="font-medium tabular-nums mt-0.5 text-[#18221D]">
                {selisihKas >= 0 ? '+' : ''}
                {formatCurrencyIDR(selisihKas)} ·{' '}
                <span className="text-[#165239]">{formatCurrencyIDR(keuntunganBersih)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#EAE4D3] bg-[#FAF8F2] flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#7A867E] flex items-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-[#165239]" />
            Otomatis sinkron ke sheet Laporan &amp; Export Excel
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[12px] font-medium text-[#526058] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={() =>
                onSubmit({
                  dayNumber,
                  picName: picName.trim() || defaultPicName,
                  entry: draftEntry,
                  aktualBukuA,
                  aktualBukuB,
                  reason,
                })
              }
              className="h-9 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Simpan &amp; Catat STO</span>
            </button>
          </div>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
};
