import React, { useState } from 'react';
import { AlertTriangle, ArrowUpRight, CheckCircle2, RotateCcw } from 'lucide-react';
import type { StoStockItem } from '../data/stoData';
import { formatCurrencyIDR } from '../../../lib/utils';
import { TablePagination } from '../../../components/ui/TablePagination';

interface StoLaporanMutasiTableProps {
  items: StoStockItem[];
  isAdmin: boolean;
  getItemStatus: (item: StoStockItem) => 'AKTIF' | 'NONAKTIF';
  onToggleStatus: (item: StoStockItem) => void;
  onOpenProductDetail: (item: StoStockItem) => void;
  onTriggerSto: (item: StoStockItem) => void;
}

export function computeStoRowMetrics(it: StoStockItem) {
  const stokAwal = it.openingStock ?? 0;
  const qtyIn = it.qtyIncoming;
  const recordedSold = (it.soldKasirOffline ?? 0) + (it.soldOnline ?? 0);
  const qtyOut =
    recordedSold > 0 ? recordedSold : Math.max(0, stokAwal + qtyIn - it.physicalRemaining);
  const stokAkhir = it.physicalRemaining;
  const crosscekRumus = Math.max(0, stokAwal + qtyIn - qtyOut);
  const selisihRumus = stokAkhir - crosscekRumus;
  const penjualan = qtyOut * it.sellingPrice;
  const laba = qtyOut * (it.sellingPrice - it.hpp);
  const marginPct =
    it.sellingPrice > 0
      ? Math.round(((it.sellingPrice - it.hpp) / it.sellingPrice) * 100)
      : 0;
  const satuan =
    it.satuan ??
    (it.productType === 'Minuman' ? 'BTL' : it.productType === 'Sembako' ? 'PAK' : 'PCS');

  return {
    stokAwal,
    qtyIn,
    qtyOut,
    stokAkhir,
    crosscekRumus,
    selisihRumus,
    penjualan,
    laba,
    marginPct,
    satuan,
  };
}

export const StoLaporanMutasiTable: React.FC<StoLaporanMutasiTableProps> = ({
  items,
  isAdmin,
  getItemStatus,
  onToggleStatus,
  onOpenProductDetail,
  onTriggerSto,
}) => {
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const pagedItems = items.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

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
      return acc;
    },
    { stokAwal: 0, qtyIn: 0, qtyOut: 0, stokAkhir: 0, crosscek: 0, penjualan: 0, laba: 0 }
  );

  return (
    <div>
    <div className="overflow-x-auto">
      <table className="w-full text-left text-[12px]">
        <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11px] text-[#526058] whitespace-nowrap">
          <tr>
            <th className="py-3 px-3 font-medium text-center">No</th>
            <th className="py-3 px-3 font-medium">Kode / Mitra &amp; Produk</th>
            <th className="py-3 px-3 font-medium">Harga &amp; Beli</th>
            <th className="py-3 px-3 font-medium text-right">Awal</th>
            <th className="py-3 px-3 font-medium text-right text-[#15803D]">IN</th>
            <th className="py-3 px-3 font-medium text-right text-[#B91C1C]">OUT</th>
            <th className="py-3 px-3 font-medium text-right">Stok Akhir</th>
            <th className="py-3 px-3 font-medium text-right">Crosscek</th>
            <th className="py-3 px-3 font-medium text-right">Penjualan</th>
            <th className="py-3 px-3 font-medium text-right">Laba (%)</th>
            <th className="py-3 px-3 font-medium text-right">Aksi</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-[#F0EBDC]">
          {items.length === 0 ? (
            <tr>
              <td colSpan={11} className="py-8 px-4 text-center text-[12.5px] text-[#7A867E]">
                Tidak ada data STO yang cocok dengan filter atau pencarian.
              </td>
            </tr>
          ) : (
            pagedItems.map((it, idx) => {
              const m = computeStoRowMetrics(it);
              const activeStatus = getItemStatus(it);
              const isActive = activeStatus === 'AKTIF';
              const hasMismatch = m.selisihRumus !== 0;

              return (
                <tr key={it.productId} className="hover:bg-[#FAF8F2]/60 transition-colors">
                  <td className="py-3 px-3 text-center text-[#7A867E] tabular-nums">{(page - 1) * PAGE_SIZE + idx + 1}</td>
                  <td className="py-3 px-3 min-w-[210px]">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onOpenProductDetail(it)}
                        className="text-left text-[12.5px] font-medium text-[#18221D] hover:text-[#165239] hover:underline cursor-pointer"
                      >
                        {it.productName}
                      </button>
                      {isAdmin ? (
                        <button
                          type="button"
                          onClick={() => onToggleStatus(it)}
                          className={`px-1.5 py-0.5 rounded text-[10px] font-medium border cursor-pointer ${
                            isActive
                              ? 'bg-[#EAF4EE] border-[#B7DFC7] text-[#15803D]'
                              : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C]'
                          }`}
                        >
                          {activeStatus}
                        </button>
                      ) : (
                        <span
                          className={`px-1.5 py-0.5 rounded text-[10px] font-medium border ${
                            isActive
                              ? 'bg-[#EAF4EE] border-[#B7DFC7] text-[#15803D]'
                              : 'bg-[#FEF2F2] border-[#FCA5A5] text-[#B91C1C]'
                          }`}
                        >
                          {activeStatus}
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-[#7A867E] mt-0.5">
                      <span className="font-mono">{it.sku}</span> · {it.supplierName} · {it.productType} ({m.satuan})
                    </div>
                  </td>
                  <td className="py-3 px-3 whitespace-nowrap">
                    <div className="font-medium text-[#165239] tabular-nums">
                      {formatCurrencyIDR(it.sellingPrice)}
                    </div>
                    <div className="text-[11px] text-[#7A867E] tabular-nums">
                      Beli: {formatCurrencyIDR(it.hpp)}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#526058]">{m.stokAwal}</td>
                  <td className="py-3 px-3 text-right tabular-nums font-medium text-[#15803D]">
                    {m.qtyIn}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums font-medium text-[#B91C1C]">
                    {m.qtyOut}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums font-medium text-[#18221D]">
                    {m.stokAkhir}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium ${
                        hasMismatch
                          ? 'bg-[#FEF3C7] text-[#B45309]'
                          : 'bg-[#EAF4EE] text-[#15803D]'
                      }`}
                      title={`Rumus: Awal (${m.stokAwal}) + IN (${m.qtyIn}) - OUT (${m.qtyOut}) = ${m.crosscekRumus}`}
                    >
                      {hasMismatch ? (
                        <AlertTriangle className="w-3 h-3" />
                      ) : (
                        <CheckCircle2 className="w-3 h-3" />
                      )}
                      {m.crosscekRumus}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums font-medium text-[#18221D] whitespace-nowrap">
                    {formatCurrencyIDR(m.penjualan)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                    <div className="font-medium text-[#165239]">{formatCurrencyIDR(m.laba)}</div>
                    <div className="text-[10.5px] text-[#7A867E]">{m.marginPct}%</div>
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1">
                      {isAdmin && !it.isStoRecorded && (
                        <button
                          type="button"
                          onClick={() => onTriggerSto(it)}
                          title="Catat STO"
                          className="px-2 py-1 rounded-lg bg-[#FAF8F2] hover:bg-[#EAF4EE] border border-[#EAE4D3] text-[#165239] text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>STO</span>
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenProductDetail(it)}
                        className="px-2 py-1 rounded-lg bg-white hover:bg-[#FAF7EE] border border-[#EAE4D3] text-[#18221D] text-[11px] font-medium inline-flex items-center gap-0.5 cursor-pointer"
                      >
                        <span>Detail</span>
                        <ArrowUpRight className="w-3 h-3 text-[#526058]" />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })
          )}
        </tbody>
        {items.length > 0 && (
          <tfoot className="bg-[#FAF8F2] border-t border-[#EAE4D3] text-[12px] font-medium text-[#18221D]">
            <tr>
              <td colSpan={3} className="py-3 px-3">
                TOTAL ({items.length} produk)
              </td>
              <td className="py-3 px-3 text-right tabular-nums">{totals.stokAwal}</td>
              <td className="py-3 px-3 text-right tabular-nums text-[#15803D]">{totals.qtyIn}</td>
              <td className="py-3 px-3 text-right tabular-nums text-[#B91C1C]">{totals.qtyOut}</td>
              <td className="py-3 px-3 text-right tabular-nums">{totals.stokAkhir}</td>
              <td className="py-3 px-3 text-right tabular-nums">{totals.crosscek}</td>
              <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                {formatCurrencyIDR(totals.penjualan)}
              </td>
              <td className="py-3 px-3 text-right tabular-nums text-[#165239] whitespace-nowrap">
                {formatCurrencyIDR(totals.laba)}
              </td>
              <td />
            </tr>
          </tfoot>
        )}
      </table>
    </div>
    <TablePagination
      totalItems={items.length}
      page={page}
      pageSize={PAGE_SIZE}
      onPageChange={setPage}
      itemLabel="produk mutasi"
    />
    </div>
  );
};
