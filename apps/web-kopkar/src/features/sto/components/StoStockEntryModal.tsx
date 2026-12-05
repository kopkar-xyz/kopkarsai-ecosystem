import React, { useMemo, useState } from 'react';
import { PackagePlus, Search, X } from 'lucide-react';
import type { ProductItem } from '../../../components/ui/ProductCard';
import type { StoStockItem } from '../data/stoData';
import { formatCurrencyIDR } from '../../../lib/utils';
import { ModalPortal } from '../../../components/ui/ModalPortal';

interface StoStockEntryModalProps {
  isOpen: boolean;
  onClose: () => void;
  catalogProducts: ProductItem[];
  existingStoItems: StoStockItem[];
  onSaveStockEntry: (payload: {
    product: ProductItem;
    stockGudang: number;
    stockEtalase: number;
    stockOnline: number;
    satuan: string;
    mode: 'ADD' | 'SET';
  }) => void;
}

export const StoStockEntryModal: React.FC<StoStockEntryModalProps> = ({
  isOpen,
  onClose,
  catalogProducts,
  existingStoItems,
  onSaveStockEntry,
}) => {
  const [search, setSearch] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
  const [selectedId, setSelectedId] = useState<string>(catalogProducts[0]?.id ?? '');
  const [stockGudang, setStockGudang] = useState<number>(10);
  const [stockEtalase, setStockEtalase] = useState<number>(10);
  const [stockOnline, setStockOnline] = useState<number>(10);
  const [satuan, setSatuan] = useState<string>('pcs');
  const [mode, setMode] = useState<'ADD' | 'SET'>('ADD');

  const supplierOptions = useMemo(
    () =>
      Array.from(
        new Set(
          catalogProducts
            .filter((p) => p.productStatus !== 'KURASI')
            .map((p) => p.supplier || 'Toko Fisik KOPKARSAI')
        )
      ).sort(),
    [catalogProducts]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return catalogProducts.filter((p) => {
      if (p.productStatus === 'KURASI') return false;
      const sup = p.supplier || 'Toko Fisik KOPKARSAI';
      if (supplierFilter !== 'ALL' && sup !== supplierFilter) return false;
      if (!q) return true;
      return `${p.name} ${sup} ${p.unit} ${p.category}`.toLowerCase().includes(q);
    });
  }, [catalogProducts, search, supplierFilter]);

  if (!isOpen) return null;

  const selectedProduct =
    filteredProducts.find((p) => p.id === selectedId) ??
    filteredProducts[0] ??
    null;

  const existingSto = selectedProduct
    ? existingStoItems.find(
        (s) =>
          s.productId === selectedProduct.id ||
          s.productName.toLowerCase() === selectedProduct.name.toLowerCase()
      )
    : undefined;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    onSaveStockEntry({
      product: selectedProduct,
      stockGudang: Math.max(0, stockGudang),
      stockEtalase: Math.max(0, stockEtalase),
      stockOnline: Math.max(0, stockOnline),
      satuan,
      mode,
    });
    onClose();
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Input Stok Masuk"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white rounded-2xl border border-[#EAE4D3] p-5 sm:p-6 space-y-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
              <PackagePlus className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-[15.5px] font-medium text-[#18221D]">
                Input Stok Masuk (Goods Receipt)
              </h3>
              <p className="text-[11.5px] text-[#7A867E]">
                Pilih produk dari daftar katalog lalu tentukan alokasi stok gudang, fisik &amp; online.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal input stok"
            className="p-1.5 rounded-lg hover:bg-[#FAF7EE] text-[#526058] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pilih Produk dari Katalog / Supplier */}
        <div className="space-y-2">
          <label className="block text-[12px] font-medium text-[#18221D]">
            Pilih Produk (Katalog &amp; Supplier ACC)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              aria-label="Filter per supplier"
              className="w-full h-9 px-3 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3] text-[12px] font-medium text-[#526058] focus:outline-none focus:border-[#165239] cursor-pointer"
            >
              <option value="ALL">Semua Supplier / Toko</option>
              {supplierOptions.map((sup) => (
                <option key={sup} value={sup}>
                  {sup}
                </option>
              ))}
            </select>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama produk..."
                className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[12.5px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
              />
            </div>
          </div>
          <select
            value={selectedProduct?.id ?? ''}
            onChange={(e) => setSelectedId(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium text-[#18221D] focus:outline-none focus:border-[#165239] cursor-pointer"
          >
            {filteredProducts.length === 0 ? (
              <option value="">Tidak ada produk yang cocok</option>
            ) : (
              filteredProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} — {p.supplier || 'Toko Fisik KOPKARSAI'} ({p.unit})
                </option>
              ))
            )}
          </select>
        </div>

        {/* Ringkasan Produk Terpilih */}
        {selectedProduct && (
          <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] p-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              {selectedProduct.image && (
                <img
                  src={selectedProduct.image}
                  alt={selectedProduct.name}
                  className="w-10 h-10 rounded-lg object-cover border border-[#EAE4D3] shrink-0"
                />
              )}
              <div className="min-w-0">
                <div className="text-[12.5px] font-medium text-[#18221D] truncate">
                  {selectedProduct.name}
                </div>
                <div className="text-[11px] text-[#7A867E] truncate">
                  {selectedProduct.supplier || 'Toko Fisik KOPKARSAI'} · {selectedProduct.unit} ·{' '}
                  {formatCurrencyIDR(selectedProduct.price)}
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10.5px] text-[#7A867E]">Stok Saat Ini</div>
              <div className="text-[12.5px] font-medium text-[#165239] tabular-nums">
                {existingSto ? `${existingSto.qtyIncoming} pcs` : 'Belum ada (0)'}
              </div>
            </div>
          </div>
        )}

        {/* Mode Input: Tambah vs Set Baru */}
        <div className="space-y-1.5">
          <span className="block text-[12px] font-medium text-[#18221D]">Mode Pencatatan</span>
          <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3]">
            <button
              type="button"
              onClick={() => setMode('ADD')}
              className={`py-1.5 px-3 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                mode === 'ADD' ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
              }`}
            >
              Tambah ke Stok (+Qty)
            </button>
            <button
              type="button"
              onClick={() => setMode('SET')}
              className={`py-1.5 px-3 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                mode === 'SET' ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
              }`}
            >
              Ganti Jumlah Stok (=Qty)
            </button>
          </div>
        </div>

        {/* Input Kuantitas Gudang, Fisik, Online & Satuan */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11.5px] font-medium text-[#1D4ED8] mb-1">
              Stok Gudang
            </label>
            <input
              type="number"
              min={0}
              value={stockGudang}
              onChange={(e) => setStockGudang(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-10 px-3 rounded-xl bg-[#EFF6FF] border border-[#BFDBFE] text-[13px] font-medium text-[#1D4ED8] tabular-nums focus:outline-none focus:border-[#2563EB]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
              Stok Fisik (Etalase)
            </label>
            <input
              type="number"
              min={0}
              value={stockEtalase}
              onChange={(e) => setStockEtalase(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-10 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[13px] font-medium text-[#18221D] tabular-nums focus:outline-none focus:border-[#165239]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#B45309] mb-1">
              Stok Online (Katalog)
            </label>
            <input
              type="number"
              min={0}
              value={stockOnline}
              onChange={(e) => setStockOnline(Math.max(0, Number(e.target.value) || 0))}
              className="w-full h-10 px-3 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] text-[13px] font-medium text-[#B45309] tabular-nums focus:outline-none focus:border-[#D97706]"
            />
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
              Satuan
            </label>
            <select
              value={satuan}
              onChange={(e) => setSatuan(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[12.5px] font-medium text-[#18221D] focus:outline-none focus:border-[#165239]"
            >
              <option value="pcs">pcs</option>
              <option value="porsi">porsi</option>
              <option value="box">box</option>
              <option value="botol">botol</option>
              <option value="sak">sak</option>
              <option value="bungkus">bungkus</option>
            </select>
          </div>
        </div>

        {/* Footer */}
        <div className="pt-2 border-t border-[#F0EBDC] flex items-center justify-between gap-3">
          <span className="text-[11.5px] text-[#7A867E] tabular-nums">
            Total input: <strong className="text-[#165239]">{stockGudang + stockEtalase + stockOnline} {satuan}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[12.5px] font-medium text-[#526058] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={!selectedProduct}
              className="px-4 py-2 rounded-xl bg-[#165239] hover:bg-[#11402c] disabled:opacity-50 text-white text-[12.5px] font-medium cursor-pointer"
            >
              Simpan Stok Masuk
            </button>
          </div>
        </div>
      </form>
      </div>
    </ModalPortal>
  );
};
