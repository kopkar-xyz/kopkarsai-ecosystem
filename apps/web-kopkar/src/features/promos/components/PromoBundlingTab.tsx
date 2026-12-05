import React, { useMemo, useState } from 'react';
import { CheckCircle2, Layers, Plus, Power, Trash2 } from 'lucide-react';
import type { ProductItem } from '../../../components/ui/ProductCard';
import type { BundleItem } from '../../products/components/ProductBundlingModal';
import { formatCurrencyIDR } from '../../../lib/utils';
import { logAdminChange } from '../../audit/data/adminChangeLog';

interface PromoBundlingTabProps {
  products: ProductItem[];
  bundles: BundleItem[];
  onSaveBundles: (next: BundleItem[]) => void;
  isReadOnly?: boolean;
  actorName: string;
  actorRole: string;
}

export const PromoBundlingTab: React.FC<PromoBundlingTabProps> = ({
  products,
  bundles,
  onSaveBundles,
  isReadOnly = false,
  actorName,
  actorRole,
}) => {
  const [name, setName] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>(['prod-03', 'prod-04']);
  const [bundlePrice, setBundlePrice] = useState(24000);
  const [quota, setQuota] = useState(20);
  const [maxPerAccount, setMaxPerAccount] = useState(2);
  const [startDate, setStartDate] = useState('2026-12-01');
  const [endDate, setEndDate] = useState('2026-12-31');
  const [autoDisableOnEmpty, setAutoDisableOnEmpty] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  const normalTotal = useMemo(
    () =>
      products
        .filter((p) => selectedIds.includes(p.id))
        .reduce((sum, p) => sum + p.price, 0),
    [products, selectedIds]
  );

  const savingsAmount = Math.max(0, normalTotal - bundlePrice);
  const savingsPct = normalTotal > 0 ? Math.round((savingsAmount / normalTotal) * 100) : 0;

  const toggleProduct = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCreateBundle = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !name.trim() || selectedIds.length < 2) return;
    const item: BundleItem = {
      id: `bnd-${Date.now()}`,
      name: name.trim(),
      productIds: selectedIds,
      bundlePrice: Math.max(1000, bundlePrice),
      normalTotal,
      quota: Math.max(1, quota),
      maxPerAccount: Math.max(1, maxPerAccount),
      startDate,
      endDate,
      isActive: true,
      autoDisableOnEmpty,
    };
    onSaveBundles([item, ...bundles]);
    logAdminChange({
      scope: 'products',
      actorName,
      actorRole,
      action: 'Buat Paket Bundling',
      target: item.name,
      detail: `${item.productIds.length} produk · Harga paket ${formatCurrencyIDR(item.bundlePrice)} (kuota ${item.quota}).`,
    });
    setName('');
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const toggleBundleActive = (bundleId: string) => {
    if (isReadOnly) return;
    const next = bundles.map((b) =>
      b.id === bundleId ? { ...b, isActive: !b.isActive } : b
    );
    onSaveBundles(next);
  };

  const deleteBundle = (bundleId: string) => {
    if (isReadOnly) return;
    onSaveBundles(bundles.filter((b) => b.id !== bundleId));
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      {/* Form Buat Paket Bundling */}
      <form
        onSubmit={handleCreateBundle}
        className="lg:col-span-5 bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 space-y-3.5 shadow-2xs"
      >
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F0EBDC]">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-[#165239]" />
            <h3 className="text-[14.5px] font-medium text-[#18221D]">
              Buat Paket Bundling Baru
            </h3>
          </div>
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#15803D]">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Tersimpan
            </span>
          )}
        </div>

        <label className="block space-y-1">
          <span className="text-[11.5px] font-medium text-[#526058]">Nama Paket Bundling</span>
          <input
            type="text"
            required
            disabled={isReadOnly}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Contoh: Paket Shift Malam Hemat"
            className="w-full px-3 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239]"
          />
        </label>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11.5px]">
            <span className="font-medium text-[#526058]">
              Pilih Produk (minimal 2 SKU · terpilih {selectedIds.length})
            </span>
            <span className="text-[#7A867E] tabular-nums">
              Normal: {formatCurrencyIDR(normalTotal)}
            </span>
          </div>
          <div className="max-h-48 overflow-y-auto rounded-xl border border-[#EAE4D3] divide-y divide-[#F0EBDC]">
            {products.map((p) => {
              const checked = selectedIds.includes(p.id);
              return (
                <label
                  key={p.id}
                  className={`flex items-center justify-between gap-2 px-3 py-2 text-[12px] cursor-pointer transition-colors ${
                    checked ? 'bg-[#EAF4EE]/60' : 'bg-white hover:bg-[#FAF8F2]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <input
                      type="checkbox"
                      disabled={isReadOnly}
                      checked={checked}
                      onChange={() => toggleProduct(p.id)}
                      className="rounded border-[#C8C0AB] text-[#165239] focus:ring-[#165239]"
                    />
                    <span className="truncate text-[#18221D]">{p.name}</span>
                  </div>
                  <span className="text-[#526058] tabular-nums shrink-0">
                    {formatCurrencyIDR(p.price)}
                  </span>
                </label>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#526058]">Harga Paket (Rp)</span>
            <input
              type="number"
              min={1000}
              disabled={isReadOnly}
              value={bundlePrice}
              onChange={(e) => setBundlePrice(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#526058]">Kuota Paket</span>
            <input
              type="number"
              min={1}
              disabled={isReadOnly}
              value={quota}
              onChange={(e) => setQuota(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] tabular-nums"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#526058]">Maks/Akun</span>
            <input
              type="number"
              min={1}
              disabled={isReadOnly}
              value={maxPerAccount}
              onChange={(e) => setMaxPerAccount(Number(e.target.value))}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] tabular-nums"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#526058]">Tanggal Mulai</span>
            <input
              type="date"
              disabled={isReadOnly}
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[11px] font-medium text-[#526058]">Tanggal Berakhir</span>
            <input
              type="date"
              disabled={isReadOnly}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px]"
            />
          </label>
        </div>

        <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] px-3 py-2.5 flex items-center justify-between text-[12px]">
          <span className="text-[#526058]">Estimasi Hemat Pembeli</span>
          <span className="font-medium text-[#165239] tabular-nums">
            {formatCurrencyIDR(savingsAmount)} ({savingsPct}%)
          </span>
        </div>

        <label className="flex items-center gap-2 text-[12px] text-[#526058] cursor-pointer">
          <input
            type="checkbox"
            disabled={isReadOnly}
            checked={autoDisableOnEmpty}
            onChange={(e) => setAutoDisableOnEmpty(e.target.checked)}
            className="rounded border-[#C8C0AB] text-[#165239]"
          />
          <span>Otomatis nonaktifkan paket jika stok salah satu item habis</span>
        </label>

        {!isReadOnly && (
          <button
            type="submit"
            disabled={selectedIds.length < 2 || !name.trim()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#165239] hover:bg-[#11402c] disabled:opacity-50 text-white font-medium text-[12.5px] transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Simpan &amp; Terbitkan Paket Bundling</span>
          </button>
        )}
      </form>

      {/* Daftar Paket Bundling */}
      <div className="lg:col-span-7 bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 space-y-3.5 shadow-2xs">
        <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F0EBDC]">
          <h3 className="text-[14.5px] font-medium text-[#18221D]">
            Daftar Paket Bundling ({bundles.length})
          </h3>
          <span className="text-[11.5px] text-[#7A867E]">
            Sinkron dengan etalase Marketplace
          </span>
        </div>

        {bundles.length === 0 ? (
          <div className="py-12 text-center text-[13px] text-[#7A867E]">
            Belum ada paket bundling yang dibuat.
          </div>
        ) : (
          <div className="space-y-3">
            {bundles.map((bnd) => {
              const itemNames = products
                .filter((p) => bnd.productIds.includes(p.id))
                .map((p) => p.name);
              const disc =
                bnd.normalTotal > 0
                  ? Math.round(((bnd.normalTotal - bnd.bundlePrice) / bnd.normalTotal) * 100)
                  : 0;

              return (
                <div
                  key={bnd.id}
                  className="rounded-xl border border-[#EAE4D3] p-3.5 sm:p-4 bg-[#FAF8F2]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-medium text-[#18221D]">
                        {bnd.name}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10.5px] font-medium ${
                          bnd.isActive
                            ? 'bg-[#EAF4EE] text-[#15803D]'
                            : 'bg-[#F3EFE2] text-[#7A867E]'
                        }`}
                      >
                        {bnd.isActive ? 'Aktif' : 'Nonaktif'}
                      </span>
                      <span className="px-2 py-0.5 rounded-lg bg-[#FEF3C7] text-[#B45309] text-[10.5px] font-medium tabular-nums">
                        Hemat {disc}%
                      </span>
                    </div>

                    <p className="text-[12px] text-[#526058] truncate">
                      Isi paket: {itemNames.join(' + ') || `${bnd.productIds.length} produk`}
                    </p>

                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-[#7A867E] tabular-nums">
                      <span>
                        Harga Paket:{' '}
                        <strong className="text-[#165239] font-medium">
                          {formatCurrencyIDR(bnd.bundlePrice)}
                        </strong>{' '}
                        <span className="line-through">{formatCurrencyIDR(bnd.normalTotal)}</span>
                      </span>
                      <span>· Kuota {bnd.quota}</span>
                      <span>· Maks {bnd.maxPerAccount}/akun</span>
                      <span>
                        · {bnd.startDate} s/d {bnd.endDate}
                      </span>
                    </div>
                  </div>

                  {!isReadOnly && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => toggleBundleActive(bnd.id)}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[11.5px] font-medium text-[#18221D] cursor-pointer"
                      >
                        <Power className="w-3.5 h-3.5 text-[#165239]" />
                        <span>{bnd.isActive ? 'Nonaktifkan' : 'Aktifkan'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteBundle(bnd.id)}
                        aria-label={`Hapus ${bnd.name}`}
                        className="p-1.5 rounded-xl border border-[#FECACA] bg-white hover:bg-[#FEF2F2] text-[#B91C1C] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
