import React, { useState } from 'react';
import { ModalPortal } from '../../../components/ui/ModalPortal';
import { PackagePlus, X } from 'lucide-react';
import type { StoStockItem } from '../data/stoData';

interface StoProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAddProduct: (item: StoStockItem, status?: 'AKTIF' | 'NONAKTIF') => void;
  initialData?: Partial<StoStockItem>;
  initialStatus?: 'AKTIF' | 'NONAKTIF';
  hideStockAllocation?: boolean;
  modalTitle?: string;
}

/**
 * Form tambah / edit produk toko dengan metadata etalase & status AKTIF/NONAKTIF.
 * Besaran stok per qty dikelola terpusat di menu Stok & STO (/sto).
 */
export const StoProductFormModal: React.FC<StoProductFormModalProps> = ({
  isOpen,
  onClose,
  onAddProduct,
  initialData,
  initialStatus = 'AKTIF',
  hideStockAllocation = false,
  modalTitle,
}) => {
  const isEditMode = Boolean(initialData);
  const [sku, setSku] = useState(initialData?.sku ?? '');
  const [productName, setProductName] = useState(initialData?.productName ?? '');
  const [productType, setProductType] = useState<StoStockItem['productType']>(
    initialData?.productType ?? 'Makanan Ringan'
  );
  const [unit, setUnit] = useState<'SAI-B' | 'SAI-T'>(initialData?.unit ?? 'SAI-B');
  const [status, setStatus] = useState<'AKTIF' | 'NONAKTIF'>(initialStatus);
  const [image, setImage] = useState(initialData?.image ?? '');
  const [ingredientsText, setIngredientsText] = useState(
    initialData?.ingredients?.join(', ') ?? ''
  );
  const [hpp, setHpp] = useState<number>(initialData?.hpp ?? 0);
  const [sellingPrice, setSellingPrice] = useState<number>(initialData?.sellingPrice ?? 0);
  const [originalPrice, setOriginalPrice] = useState<number>(initialData?.originalPrice ?? 0);
  const [stockEtalase, setStockEtalase] = useState<number>(initialData?.stockEtalase ?? 0);
  const [stockIchibasai, setStockIchibasai] = useState<number>(initialData?.stockIchibasai ?? 0);

  if (!isOpen) return null;

  const discountPct =
    originalPrice > sellingPrice && sellingPrice > 0
      ? Math.round(((originalPrice - sellingPrice) / originalPrice) * 100)
      : 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productName.trim()) return;
    const total = hideStockAllocation
      ? (initialData?.qtyIncoming ?? 0)
      : Math.max(0, stockEtalase) + Math.max(0, stockIchibasai);

    onAddProduct(
      {
        productId: initialData?.productId ?? `sto-${Date.now()}`,
        sku: sku.trim() || `KOP-${Date.now().toString().slice(-4)}`,
        productName: productName.trim(),
        supplierName: initialData?.supplierName ?? 'Toko Fisik KOPKARSAI',
        sourceType: initialData?.sourceType ?? 'TOKO_FISIK',
        unit,
        productType,
        image: image.trim() || undefined,
        ingredients: ingredientsText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        isPerishable: productType === 'Makanan Basah' || productType === 'Minuman',
        hpp: Math.max(0, hpp),
        originalPrice: originalPrice > sellingPrice ? originalPrice : undefined,
        sellingPrice: Math.max(0, sellingPrice),
        discountPct: discountPct > 0 ? discountPct : undefined,
        qtyIncoming: total,
        stockEtalase: hideStockAllocation ? (initialData?.stockEtalase ?? 0) : Math.max(0, stockEtalase),
        stockIchibasai: hideStockAllocation ? (initialData?.stockIchibasai ?? 0) : Math.max(0, stockIchibasai),
        soldKasirOffline: 0,
        soldOnline: 0,
        physicalRemaining: total,
        isStoRecorded: false,
        isRemainderReturned: false,
      },
      status
    );
    onClose();
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#EAE4D3] p-5 sm:p-6 space-y-4 shadow-2xl text-xs"
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
              <PackagePlus className="w-4.5 h-4.5" />
            </div>
            <div>
              <h3 className="text-[15.5px] font-medium text-[#18221D]">
                {modalTitle || (hideStockAllocation ? 'Tambah Produk Toko' : 'Tambah Produk & Alokasi Stok')}
              </h3>
              <p className="text-[11.5px] text-[#7A867E]">
                {isEditMode
                  ? 'Perbarui identitas, harga, komposisi, dan status tampilan etalase produk.'
                  : hideStockAllocation
                    ? 'Tambahkan produk retail milik toko koperasi ke master katalog.'
                    : 'Input produk baru sekaligus alokasi stok fisik etalase & online.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal produk"
            className="p-1.5 rounded-lg hover:bg-[#FAF7EE] text-[#526058] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Bagian 1: Identitas Produk */}
        <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2]/60 p-3.5 space-y-3">
          <div className="text-[11px] font-medium uppercase tracking-wider text-[#7A867E]">
            Identitas Produk
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
                Barcode / SKU
              </label>
              <input
                type="text"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="Contoh: KOP-MIN-001"
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
              />
            </div>
            <div className="sm:col-span-8">
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
                Nama Produk *
              </label>
              <input
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="Contoh: Air Mineral Botol 600ml"
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
            <div className="sm:col-span-4">
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">Kategori</label>
              <select
                value={productType}
                onChange={(e) => setProductType(e.target.value as StoStockItem['productType'])}
                className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239]"
              >
                <option value="Makanan Basah">Makanan Basah</option>
                <option value="Makanan Ringan">Makanan Ringan</option>
                <option value="Minuman">Minuman</option>
                <option value="Sembako">Sembako</option>
              </select>
            </div>
            <div className="sm:col-span-3">
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">Unit Lokasi</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as 'SAI-B' | 'SAI-T')}
                className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239]"
              >
                <option value="SAI-B">SAI-B</option>
                <option value="SAI-T">SAI-T</option>
              </select>
            </div>
            <div className="sm:col-span-5">
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">Status Produk</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as 'AKTIF' | 'NONAKTIF')}
                className="w-full h-9 px-2.5 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] font-medium text-[#18221D] focus:outline-none focus:border-[#165239]"
              >
                <option value="AKTIF">AKTIF (Tampil di Etalase)</option>
                <option value="NONAKTIF">NONAKTIF (Disembunyikan)</option>
              </select>
            </div>
          </div>
        </div>

        {/* Bagian 2: Harga & Tampilan */}
        <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2]/60 p-3.5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#7A867E]">
              Harga &amp; Tampilan
            </span>
            {discountPct > 0 && (
              <span className="px-2 py-0.5 rounded-md bg-[#EAF4EE] text-[#15803D] text-[10.5px] font-medium">
                Diskon {discountPct}%
              </span>
            )}
          </div>

          <div className={`grid gap-3 ${hideStockAllocation ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-5'}`}>
            <div>
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
                Harga Beli / HPP (Rp) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={hpp || ''}
                onChange={(e) => setHpp(Number(e.target.value) || 0)}
                placeholder="Contoh: 2500"
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] tabular-nums focus:outline-none focus:border-[#165239]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
                Harga Jual (Rp) *
              </label>
              <input
                type="number"
                min={0}
                required
                value={sellingPrice || ''}
                onChange={(e) => setSellingPrice(Number(e.target.value) || 0)}
                placeholder="Contoh: 3500"
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] font-medium text-[#165239] tabular-nums focus:outline-none focus:border-[#165239]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
                Harga Coret (Opsional)
              </label>
              <input
                type="number"
                min={0}
                value={originalPrice || ''}
                onChange={(e) => setOriginalPrice(Number(e.target.value) || 0)}
                placeholder="Opsional"
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] tabular-nums focus:outline-none focus:border-[#165239]"
              />
            </div>
            {!hideStockAllocation && (
              <>
                <div>
                  <label className="block text-[11.5px] font-medium text-[#526058] mb-1">Stok Fisik</label>
                  <input
                    type="number"
                    min={0}
                    value={stockEtalase}
                    onChange={(e) => setStockEtalase(Number(e.target.value) || 0)}
                    className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#EAE4D3] font-medium tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11.5px] font-medium text-[#B45309] mb-1">Stok Online</label>
                  <input
                    type="number"
                    min={0}
                    value={stockIchibasai}
                    onChange={(e) => setStockIchibasai(Number(e.target.value) || 0)}
                    className="w-full h-9 px-2.5 rounded-xl bg-[#FFFBEB] border border-[#FDE68A] font-medium text-[#B45309] tabular-nums"
                  />
                </div>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
                URL Foto Produk (Opsional)
              </label>
              <input
                type="text"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://... atau /images/products/..."
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
                Komposisi / Catatan (Opsional)
              </label>
              <input
                type="text"
                value={ingredientsText}
                onChange={(e) => setIngredientsText(e.target.value)}
                placeholder="Contoh: Air mineral, Kemasan botol 600ml"
                className="w-full h-9 px-3 rounded-lg bg-white border border-[#EAE4D3] text-[12.5px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0EBDC]">
          {isEditMode ? (
            <span className="text-[11px] text-[#7A867E]">
              Perubahan informasi produk akan langsung diperbarui pada katalog.
            </span>
          ) : hideStockAllocation ? (
            <span className="text-[11px] text-[#7A867E]">
              Stok awal diset 0 dan diatur di menu <strong className="text-[#526058]">Stok &amp; STO</strong>.
            </span>
          ) : (
            <span />
          )}
          <div className="flex items-center gap-2 ml-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[12px] font-medium text-[#526058] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium cursor-pointer"
            >
              {isEditMode
                ? 'Simpan Perubahan'
                : hideStockAllocation
                  ? 'Simpan Produk'
                  : 'Simpan ke Stok & STO'}
            </button>
          </div>
        </div>
      </form>
      </div>
    </ModalPortal>
  );
};
