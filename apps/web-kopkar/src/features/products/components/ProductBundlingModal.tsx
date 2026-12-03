import React, { useMemo, useState } from 'react';
import { ModalPortal } from '../../../components/ui/ModalPortal';
import { CheckCircle2, Layers, Search, Tag, X } from 'lucide-react';
import { CATALOG_PRODUCTS } from '../data/catalogProductsData';
import type { ProductItem } from '../../../components/ui/ProductCard';
import { ProductDetailDiscountCard } from './ProductDetailDiscountCard';
import { formatCurrencyIDR } from '../../../lib/utils';
import { logAdminChange } from '../../audit/data/adminChangeLog';

export interface BundleItem {
  id: string;
  name: string;
  productIds: string[];
  bundlePrice: number;
  normalTotal: number;
  quota: number;
  maxPerAccount: number;
  startDate: string;
  endDate: string;
  isActive: boolean;
  autoDisableOnEmpty: boolean;
}

interface ProductBundlingModalProps {
  isOpen: boolean;
  onClose: () => void;
  products?: ProductItem[];
  actorName?: string;
  actorRole?: string;
}

const STORAGE_KEY = 'kopkar_product_bundles_v1';

function loadBundles(): BundleItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage error
  }
  return [
    {
      id: 'bnd-1',
      name: 'Kombo Hemat Sarapan Pagi',
      productIds: ['prod-03', 'prod-04'],
      bundlePrice: 24000,
      normalTotal: 29000,
      quota: 25,
      maxPerAccount: 2,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      isActive: true,
      autoDisableOnEmpty: true,
    },
  ];
}

export const ProductBundlingModal: React.FC<ProductBundlingModalProps> = ({
  isOpen,
  onClose,
  products,
  actorName = 'Admin Toko',
  actorRole = 'Admin Toko',
}) => {
  const [modalTab, setModalTab] = useState<'DISCOUNT' | 'BUNDLING'>('DISCOUNT');
  const [promoSearch, setPromoSearch] = useState('');
  const [supplierFilter, setSupplierFilter] = useState<string>('ALL');
  const [bundles, setBundles] = useState<BundleItem[]>(loadBundles);
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(['prod-03', 'prod-04']);
  const [bundlePrice, setBundlePrice] = useState(24000);
  const [quota, setQuota] = useState(20);
  const [maxPerAccount, setMaxPerAccount] = useState(2);
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [autoDisableOnEmpty, setAutoDisableOnEmpty] = useState(true);
  const [saved, setSaved] = useState(false);

  const activeProducts = useMemo(
    () => (products ?? CATALOG_PRODUCTS).filter((p) => p.productStatus !== 'KURASI'),
    [products]
  );

  const supplierOptions = useMemo(
    () =>
      Array.from(
        new Set(activeProducts.map((p) => p.supplier || 'Toko Fisik KOPKARSAI'))
      ).sort(),
    [activeProducts]
  );

  const [selectedPromoId, setSelectedPromoId] = useState<string>(activeProducts[0]?.id ?? 'prod-01');

  const filteredPromoProducts = useMemo(() => {
    const q = promoSearch.trim().toLowerCase();
    return activeProducts.filter((p) => {
      const sup = p.supplier || 'Toko Fisik KOPKARSAI';
      if (supplierFilter !== 'ALL' && sup !== supplierFilter) return false;
      if (!q) return true;
      return `${p.name} ${sup} ${p.unit}`.toLowerCase().includes(q);
    });
  }, [activeProducts, promoSearch, supplierFilter]);

  if (!isOpen) return null;

  const activePromoProduct =
    filteredPromoProducts.find((p) => p.id === selectedPromoId) ??
    filteredPromoProducts[0] ??
    activeProducts[0];
  const normalTotal = activeProducts
    .filter((p) => selectedIds.includes(p.id))
    .reduce((s, p) => s + p.price, 0);

  const saveList = (next: BundleItem[]) => {
    setBundles(next);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage error
    }
  };

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || selectedIds.length < 2) return;
    const next: BundleItem[] = [
      {
        id: `bnd-${Date.now()}`,
        name: name.trim(),
        productIds: selectedIds,
        bundlePrice,
        normalTotal,
        quota,
        maxPerAccount,
        startDate,
        endDate,
        isActive: true,
        autoDisableOnEmpty,
      },
      ...bundles,
    ];
    saveList(next);
    logAdminChange({
      scope: 'products',
      actorName: 'Admin Toko',
      actorRole: 'Admin Toko',
      action: 'Buat Paket Bundling',
      target: name.trim(),
      detail: `${selectedIds.length} komponen · Harga Rp ${bundlePrice.toLocaleString('id-ID')} · Kuota ${quota}`,
    });
    setName('');
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const toggleBundleActive = (id: string) => {
    const next = bundles.map((b) => (b.id === id ? { ...b, isActive: !b.isActive } : b));
    saveList(next);
    const t = next.find((b) => b.id === id);
    if (t) {
      logAdminChange({
        scope: 'products',
        actorName: 'Admin Toko',
        actorRole: 'Admin Toko',
        action: 'Ubah Status Bundling',
        target: t.name,
        detail: `Status paket diubah menjadi ${t.isActive ? 'AKTIF' : 'NONAKTIF'}`,
      });
    }
  };

  return (
    <ModalPortal>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl border border-[#EAE4D3] p-5 sm:p-6 space-y-4 shadow-2xl text-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
              {modalTab === 'DISCOUNT' ? <Tag className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
            </div>
            <div>
              <h3 className="text-[15.5px] font-medium text-[#18221D]">
                Manajemen Promo &amp; Paket Bundling
              </h3>
              <p className="text-[11.5px] text-[#7A867E]">
                Atur diskon bertingkat per produk (Shopee-style) atau buat paket kombo hemat terpusat.
              </p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Tutup modal promo dan bundling" className="p-1.5 rounded-lg hover:bg-[#FAF7EE] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Switcher Tab: Diskon Produk vs Paket Bundling */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3]">
          <button
            type="button"
            onClick={() => setModalTab('DISCOUNT')}
            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              modalTab === 'DISCOUNT' ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
            }`}
          >
            <Tag className="w-3.5 h-3.5" />
            <span>Diskon Produk</span>
          </button>
          <button
            type="button"
            onClick={() => setModalTab('BUNDLING')}
            className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
              modalTab === 'BUNDLING' ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Paket Bundling ({bundles.length})</span>
          </button>
        </div>

        {modalTab === 'DISCOUNT' && (
          <div className="space-y-4">
            <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] p-3.5 space-y-2.5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span className="text-[12px] font-medium text-[#18221D]">
                  Pilih Produk yang Akan Dipromosikan
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={supplierFilter}
                    onChange={(e) => setSupplierFilter(e.target.value)}
                    aria-label="Filter produk per supplier"
                    className="h-8 px-2.5 rounded-lg bg-white border border-[#EAE4D3] text-[11.5px] font-medium text-[#526058] focus:outline-none focus:border-[#165239] cursor-pointer"
                  >
                    <option value="ALL">Semua Supplier / Toko</option>
                    {supplierOptions.map((sup) => (
                      <option key={sup} value={sup}>
                        {sup}
                      </option>
                    ))}
                  </select>
                  <div className="relative w-full sm:w-48">
                    <Search className="w-3.5 h-3.5 text-[#7A867E] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={promoSearch}
                      onChange={(e) => setPromoSearch(e.target.value)}
                      placeholder="Cari produk..."
                      className="w-full h-8 pl-8 pr-3 rounded-lg bg-white border border-[#EAE4D3] text-[12px] text-[#18221D] focus:outline-none focus:border-[#165239]"
                    />
                  </div>
                </div>
              </div>
              <select
                value={activePromoProduct?.id ?? ''}
                onChange={(e) => setSelectedPromoId(e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium text-[#18221D] focus:outline-none focus:border-[#165239] cursor-pointer"
              >
                {filteredPromoProducts.length === 0 ? (
                  <option value="">Tidak ada produk pada supplier/pencarian ini</option>
                ) : (
                  filteredPromoProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} — {p.supplier || 'Toko Fisik KOPKARSAI'} ({p.unit}) · {formatCurrencyIDR(p.price)}
                    </option>
                  ))
                )}
              </select>
            </div>

            {activePromoProduct && (
              <ProductDetailDiscountCard
                key={activePromoProduct.id}
                productId={activePromoProduct.id}
                productName={activePromoProduct.name}
                sellingPrice={activePromoProduct.price}
                actorName={actorName}
                actorRole={actorRole}
              />
            )}
          </div>
        )}

        {modalTab === 'BUNDLING' && (
          <>
            <form onSubmit={handleCreate} className="space-y-3 p-4 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]">
          <div>
            <label className="block text-[11px] font-medium text-[#526058] mb-1">Nama Paket Bundling *</label>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="cth: Paket Kombo Lembur Shift B" className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3]" />
          </div>

          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
              <label className="block text-[11px] font-medium text-[#526058]">Pilih Komponen Produk (min. 2)</label>
              <select
                value={supplierFilter}
                onChange={(e) => setSupplierFilter(e.target.value)}
                aria-label="Filter komponen bundling per supplier"
                className="h-7 px-2 rounded-lg bg-white border border-[#EAE4D3] text-[11px] font-medium text-[#526058] cursor-pointer"
              >
                <option value="ALL">Semua Supplier / Toko</option>
                {supplierOptions.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-32 overflow-y-auto">
              {filteredPromoProducts.map((p) => (
                <label key={p.id} className="flex items-center justify-between gap-2 p-2 rounded-lg bg-white border border-[#EAE4D3] cursor-pointer">
                  <span className="flex items-center gap-2 truncate">
                    <input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggleProduct(p.id)} className="accent-[#165239]" />
                    <span className="truncate font-medium">{p.name}</span>
                  </span>
                  <span className="text-[11px] text-[#7A867E] shrink-0">{formatCurrencyIDR(p.price)}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            <div>
              <label className="block text-[11px] text-[#526058] mb-1">Harga Paket ({formatCurrencyIDR(normalTotal)})</label>
              <input type="number" min={0} value={bundlePrice} onChange={(e) => setBundlePrice(Number(e.target.value) || 0)} className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#EAE4D3] font-semibold text-[#165239]" />
            </div>
            <div>
              <label className="block text-[11px] text-[#526058] mb-1">Kuota</label>
              <input type="number" min={1} value={quota} onChange={(e) => setQuota(Number(e.target.value) || 1)} className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#EAE4D3]" />
            </div>
            <div>
              <label className="block text-[11px] text-[#526058] mb-1">Maks / Akun</label>
              <input type="number" min={1} value={maxPerAccount} onChange={(e) => setMaxPerAccount(Number(e.target.value) || 1)} className="w-full h-9 px-2.5 rounded-xl bg-white border border-[#EAE4D3]" />
            </div>
            <div>
              <label className="block text-[11px] text-[#526058] mb-1">Mulai</label>
              <input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} className="w-full h-9 px-2 rounded-xl bg-white border border-[#EAE4D3]" />
            </div>
            <div>
              <label className="block text-[11px] text-[#526058] mb-1">Selesai</label>
              <input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} className="w-full h-9 px-2 rounded-xl bg-white border border-[#EAE4D3]" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-[11.5px] text-[#526058] cursor-pointer">
              <input type="checkbox" checked={autoDisableOnEmpty} onChange={(e) => setAutoDisableOnEmpty(e.target.checked)} className="accent-[#165239]" />
              <span>Nonaktif otomatis jika salah satu komponen habis</span>
            </label>
            <div className="flex items-center gap-2">
              {saved && <span className="text-[#15803D] inline-flex items-center gap-1 font-medium"><CheckCircle2 className="w-3.5 h-3.5" />Paket diterbitkan!</span>}
              <button type="submit" disabled={selectedIds.length < 2} className="px-4 py-2 rounded-xl bg-[#165239] text-white font-semibold cursor-pointer disabled:opacity-50">
                Terbitkan Paket Bundling
              </button>
            </div>
          </div>
        </form>

        <div className="space-y-2">
          <div className="font-semibold text-[#18221D]">Daftar Paket Bundling ({bundles.length})</div>
          {bundles.map((b) => (
            <div key={b.id} className="p-3 rounded-xl border border-[#EAE4D3] flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-[#18221D] flex items-center gap-2">
                  <span>{b.name}</span>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${b.isActive ? 'bg-[#EAF4EE] text-[#15803D]' : 'bg-slate-100 text-slate-600'}`}>
                    {b.isActive ? 'AKTIF' : 'NONAKTIF'}
                  </span>
                </div>
                <div className="text-[11px] text-[#7A867E]">{b.productIds.length} produk · Kuota {b.quota} · {b.startDate} s.d. {b.endDate}</div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <span className="font-bold text-[#165239]">{formatCurrencyIDR(b.bundlePrice)}</span>
                  <span className="ml-1.5 line-through text-[#7A867E]">{formatCurrencyIDR(b.normalTotal)}</span>
                </div>
                <button type="button" onClick={() => toggleBundleActive(b.id)} className="px-2.5 py-1 rounded-lg border border-[#EAE4D3] text-[11px] font-medium hover:bg-[#FAF7EE] cursor-pointer">
                  {b.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                </button>
              </div>
            </div>
          ))}
        </div>
          </>
        )}
      </div>
      </div>
    </ModalPortal>
  );
};
