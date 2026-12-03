import React, { useState } from 'react';
import { ModalPortal } from '../../../components/ui/ModalPortal';
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import type { StoStockItem } from '../../sto/data/stoData';

interface BulkProductRow {
  sku: string;
  productName: string;
  productType: StoStockItem['productType'];
  unit: 'SAI-B' | 'SAI-T';
  hpp: number;
  sellingPrice: number;
  status: 'AKTIF' | 'NONAKTIF';
  valid: boolean;
}

interface ProductBulkImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImportProducts: (items: Array<{ sto: StoStockItem; status: 'AKTIF' | 'NONAKTIF' }>) => void;
}

const VALID_TYPES: StoStockItem['productType'][] = [
  'Makanan Basah',
  'Makanan Ringan',
  'Minuman',
  'Sembako',
];

export const ProductBulkImportModal: React.FC<ProductBulkImportModalProps> = ({
  isOpen,
  onClose,
  onImportProducts,
}) => {
  const [rows, setRows] = useState<BulkProductRow[]>([]);

  if (!isOpen) return null;

  const parseCsv = (raw: string) => {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parsed: BulkProductRow[] = [];
    for (const line of lines) {
      const cols = line.split(/[;,|\t]/).map((c) => c.trim());
      if (cols.length < 6) continue;
      const hpp = Number(cols[4]);
      const sellingPrice = Number(cols[5]);
      if (Number.isNaN(hpp) || Number.isNaN(sellingPrice)) continue;
      const pType = VALID_TYPES.includes(cols[2] as StoStockItem['productType'])
        ? (cols[2] as StoStockItem['productType'])
        : 'Makanan Ringan';
      const unit = cols[3].toUpperCase() === 'SAI-T' ? 'SAI-T' : 'SAI-B';
      const status = cols[6]?.toUpperCase() === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF';
      parsed.push({
        sku: cols[0],
        productName: cols[1],
        productType: pType,
        unit,
        hpp: Math.max(0, hpp),
        sellingPrice: Math.max(0, sellingPrice),
        status,
        valid: Boolean(cols[0] && cols[1] && sellingPrice > 0),
      });
    }
    setRows(parsed);
  };

  const handleDownloadTemplate = () => {
    const csv =
      'SKU,Nama Produk,Kategori,Unit,HPP,Harga Jual,Status\n' +
      'KOP-AIR-001,Air Mineral Botol 600ml,Minuman,SAI-B,2500,4000,AKTIF\n' +
      'KOP-ATK-002,Pulpen Gel Hitam,Sembako,SAI-T,2000,3500,AKTIF\n';
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'template_import_produk_kopkar.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => parseCsv(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleConfirmImport = () => {
    const validRows = rows.filter((r) => r.valid);
    if (validRows.length === 0) return;
    const payload = validRows.map((r, idx) => ({
      status: r.status,
      sto: {
        productId: `bulk-${Date.now()}-${idx}`,
        sku: r.sku,
        productName: r.productName,
        supplierName: 'Toko Fisik KOPKARSAI',
        sourceType: 'TOKO_FISIK' as const,
        unit: r.unit,
        productType: r.productType,
        isPerishable: r.productType === 'Makanan Basah' || r.productType === 'Minuman',
        hpp: r.hpp,
        sellingPrice: r.sellingPrice,
        qtyIncoming: 0,
        stockEtalase: 0,
        stockIchibasai: 0,
        soldKasirOffline: 0,
        soldOnline: 0,
        physicalRemaining: 0,
        isStoRecorded: false,
        isRemainderReturned: false,
      },
    }));
    onImportProducts(payload);
    setRows([]);
    onClose();
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#EAE4D3] p-5 sm:p-6 space-y-4 shadow-2xl text-xs"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#F0EBDC]">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#165239]" />
            <div>
              <h3 className="text-base font-semibold text-[#18221D]">Import Massal Produk Toko (CSV / Excel)</h3>
              <p className="text-[11px] text-[#7A867E]">Stok awal diset 0 dan diatur selanjutnya di menu Stok &amp; STO.</p>
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#FAF7EE] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleDownloadTemplate}
            className="px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#F0EBDC] font-medium inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh Template CSV</span>
          </button>
          <button
            type="button"
            onClick={() =>
              parseCsv(
                'SKU,Nama Produk,Kategori,Unit,HPP,Harga Jual,Status\n' +
                  'KOP-AIR-001,Air Mineral 600ml,Minuman,SAI-B,2500,4000,AKTIF\n' +
                  'KOP-SNK-002,Keripik Singkong Pedas,Makanan Ringan,SAI-T,4500,6000,AKTIF\n'
              )
            }
            className="px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] font-medium cursor-pointer"
          >
            Simulasi Isi File
          </button>
          <label className="px-3.5 py-1.5 rounded-xl bg-[#165239] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Pilih File CSV</span>
            <input type="file" accept=".csv,.txt,.tsv" onChange={handleFileChange} className="hidden" />
          </label>
        </div>

        {rows.length > 0 && (
          <div className="overflow-x-auto border border-[#EAE4D3] rounded-xl">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3]">
                <tr>
                  <th className="py-2 px-3">SKU</th>
                  <th className="py-2 px-3">Nama Produk</th>
                  <th className="py-2 px-3">Kategori · Unit</th>
                  <th className="py-2 px-3">Harga Jual</th>
                  <th className="py-2 px-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBDC]">
                {rows.map((r, i) => (
                  <tr key={`${r.sku}-${i}`}>
                    <td className="py-2 px-3 font-mono">{r.sku}</td>
                    <td className="py-2 px-3 font-semibold">{r.productName}</td>
                    <td className="py-2 px-3">{r.productType} · {r.unit}</td>
                    <td className="py-2 px-3">Rp {r.sellingPrice.toLocaleString('id-ID')}</td>
                    <td className="py-2 px-3 font-semibold text-[#165239]">{r.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex justify-end gap-2 pt-2 border-t border-[#F0EBDC]">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE4D3] font-medium cursor-pointer">Batal</button>
          <button
            type="button"
            disabled={rows.filter((r) => r.valid).length === 0}
            onClick={handleConfirmImport}
            className="px-4 py-2 rounded-xl bg-[#165239] text-white font-semibold cursor-pointer disabled:opacity-45"
          >
            Import {rows.filter((r) => r.valid).length} Produk ke Katalog &amp; STO
          </button>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
};
