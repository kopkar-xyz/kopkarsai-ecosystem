import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Percent,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type { ProductItem } from '../../../components/ui/ProductCard';
import { formatCurrencyIDR } from '../../../lib/utils';
import { logAdminChange } from '../../audit/data/adminChangeLog';
import { ProductDetailDiscountCard } from '../../products/components/ProductDetailDiscountCard';
import { ModalPortal } from '../../../components/ui/ModalPortal';
import {
  computeMarginPct,
  computePromoPrice,
  getProductHpp,
  getPromoLifecycleStatus,
  type StoredProductDiscount,
} from '../data/promoStore';

interface PromoDiscountTabProps {
  products: ProductItem[];
  discounts: Record<string, StoredProductDiscount>;
  onSaveDiscounts: (next: Record<string, StoredProductDiscount>) => void;
  isReadOnly?: boolean;
  actorName: string;
  actorRole: string;
}

export const PromoDiscountTab: React.FC<PromoDiscountTabProps> = ({
  products,
  discounts,
  onSaveDiscounts,
  isReadOnly = false,
  actorName,
  actorRole,
}) => {
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState<'ALL' | 'SAI-B' | 'SAI-T'>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Bulk discount bar state
  const [bulkName, setBulkName] = useState('Promo Hemat Koperasi');
  const [bulkPromoType, setBulkPromoType] = useState<'REGULAR' | 'FLASH_SALE'>('REGULAR');
  const [bulkGeneralPct, setBulkGeneralPct] = useState(5);
  const [bulkMemberPct, setBulkMemberPct] = useState(12);
  const bulkStartDate = '2026-12-01';
  const [bulkEndDate, setBulkEndDate] = useState('2026-12-31');
  const [bulkAppliedMsg, setBulkAppliedMsg] = useState('');

  // Single SKU detail modal
  const [detailProduct, setDetailProduct] = useState<ProductItem | null>(null);

  const sourceOptions = useMemo(
    () =>
      Array.from(
        new Set(products.map((p) => p.supplier || 'Toko Fisik KOPKARSAI'))
      ).sort(),
    [products]
  );

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      const sup = p.supplier || 'Toko Fisik KOPKARSAI';
      if (unitFilter !== 'ALL' && p.unit !== unitFilter) return false;
      if (sourceFilter !== 'ALL' && sup !== sourceFilter) return false;
      if (!q) return true;
      return `${p.name} ${sup} ${p.productType} ${p.unit}`.toLowerCase().includes(q);
    });
  }, [products, search, unitFilter, sourceFilter]);

  const riskyBulkCount = useMemo(() => {
    return products
      .filter((p) => selectedIds.includes(p.id))
      .filter((p) => {
        const hpp = getProductHpp(p);
        const promoPrice = computePromoPrice(p.price, bulkMemberPct);
        return promoPrice <= hpp;
      }).length;
  }, [products, selectedIds, bulkMemberPct]);

  const toggleSelectAll = () => {
    if (selectedIds.length === filteredProducts.length && filteredProducts.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredProducts.map((p) => p.id));
    }
  };

  const toggleSelectOne = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleApplyBulkDiscount = () => {
    if (isReadOnly || selectedIds.length === 0) return;
    const next = { ...discounts };
    selectedIds.forEach((id) => {
      const prod = products.find((p) => p.id === id);
      if (!prod) return;
      next[id] = {
        enabled: true,
        promoType: bulkPromoType,
        promoName: bulkName.trim() || 'Promo Hemat Koperasi',
        visibleTo: 'ALL',
        originalPrice: prod.price,
        generalDiscountPct: Math.max(0, Math.min(80, bulkGeneralPct)),
        memberDiscountPct: Math.max(0, Math.min(80, bulkMemberPct)),
        promoQuota: 30,
        maxPerAccount: 2,
        startDate: bulkStartDate,
        endDate: bulkEndDate,
        startTime: '07:00',
        endTime: '17:00',
      };
    });
    onSaveDiscounts(next);
    logAdminChange({
      scope: 'products',
      actorName,
      actorRole,
      action: 'Terapkan Diskon Massal',
      target: `${selectedIds.length} SKU`,
      detail: `${bulkName} · Umum ${bulkGeneralPct}%, Anggota ${bulkMemberPct}% (${bulkStartDate} s/d ${bulkEndDate}).`,
    });
    setBulkAppliedMsg(`Diskon massal diterapkan ke ${selectedIds.length} produk.`);
    setSelectedIds([]);
    setTimeout(() => setBulkAppliedMsg(''), 3000);
  };

  const handleToggleProductDiscount = (prod: ProductItem) => {
    if (isReadOnly) return;
    const current = discounts[prod.id];
    const next: Record<string, StoredProductDiscount> = {
      ...discounts,
      [prod.id]: current
        ? { ...current, enabled: !current.enabled }
        : {
            enabled: true,
            promoType: 'REGULAR',
            promoName: 'Promo Reguler Koperasi',
            visibleTo: 'ALL',
            originalPrice: prod.price,
            generalDiscountPct: 5,
            memberDiscountPct: 10,
            promoQuota: 25,
            maxPerAccount: 2,
            startDate: '2026-12-01',
            endDate: '2026-12-31',
            startTime: '07:00',
            endTime: '17:00',
          },
    };
    onSaveDiscounts(next);
  };

  return (
    <div className="space-y-4">
      {/* Toolbar Filter */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 space-y-3 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama SKU, kategori, atau mitra supplier..."
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={sourceFilter}
              onChange={(e) => setSourceFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-[#EAE4D3] bg-white text-[12px] text-[#18221D]"
            >
              <option value="ALL">Semua Sumber / Mitra</option>
              {sourceOptions.map((sup) => (
                <option key={sup} value={sup}>
                  {sup}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] p-0.5">
              {(['ALL', 'SAI-B', 'SAI-T'] as const).map((u) => (
                <button
                  key={u}
                  type="button"
                  onClick={() => setUnitFilter(u)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                    unitFilter === u
                      ? 'bg-[#165239] text-white'
                      : 'text-[#526058] hover:text-[#18221D]'
                  }`}
                >
                  {u === 'ALL' ? 'Semua' : u}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Bulk Action Bar ala Shopee Seller Center */}
        {!isReadOnly && (
          <div className="rounded-xl border border-[#D4E7DA] bg-[#F7FBF8] p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12px] font-medium text-[#165239]">
                <Percent className="w-4 h-4" />
                <span>
                  Atur Diskon Massal ({selectedIds.length} SKU dipilih)
                </span>
              </div>
              {bulkAppliedMsg && (
                <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#15803D]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {bulkAppliedMsg}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-7 gap-2 items-end">
              <label className="col-span-2 sm:col-span-1 xl:col-span-2 block space-y-1">
                <span className="text-[10.5px] text-[#526058]">Nama Promo</span>
                <input
                  type="text"
                  value={bulkName}
                  onChange={(e) => setBulkName(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4D3] bg-white text-[12px]"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[10.5px] text-[#526058]">Tipe</span>
                <select
                  value={bulkPromoType}
                  onChange={(e) =>
                    setBulkPromoType(e.target.value as 'REGULAR' | 'FLASH_SALE')
                  }
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4D3] bg-white text-[12px]"
                >
                  <option value="REGULAR">Reguler</option>
                  <option value="FLASH_SALE">Flash Sale</option>
                </select>
              </label>

              <label className="block space-y-1">
                <span className="text-[10.5px] text-[#526058]">Diskon Umum (%)</span>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={bulkGeneralPct}
                  onChange={(e) => setBulkGeneralPct(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[10.5px] text-[#526058]">Diskon Anggota (%)</span>
                <input
                  type="number"
                  min={0}
                  max={80}
                  value={bulkMemberPct}
                  onChange={(e) => setBulkMemberPct(Number(e.target.value))}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
                />
              </label>

              <label className="block space-y-1">
                <span className="text-[10.5px] text-[#526058]">Berakhir</span>
                <input
                  type="date"
                  value={bulkEndDate}
                  onChange={(e) => setBulkEndDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 rounded-lg border border-[#EAE4D3] bg-white text-[12px]"
                />
              </label>

              <button
                type="button"
                disabled={selectedIds.length === 0}
                onClick={handleApplyBulkDiscount}
                className="px-3 py-1.5 rounded-lg bg-[#165239] hover:bg-[#11402c] disabled:opacity-45 text-white text-[12px] font-medium cursor-pointer whitespace-nowrap"
              >
                Terapkan ({selectedIds.length})
              </button>
            </div>

            {riskyBulkCount > 0 && (
              <div className="flex items-center gap-2 text-[11.5px] text-[#B45309] bg-[#FEF3C7] border border-[#FDE68A] rounded-lg px-3 py-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  Perhatian: {riskyBulkCount} SKU terpilih akan memiliki harga promo di bawah atau sama dengan HPP jika diskon anggota {bulkMemberPct}% diterapkan.
                </span>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Daftar Produk & Status Diskon */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11px] font-medium text-[#526058] uppercase tracking-wide">
                {!isReadOnly && (
                  <th className="py-3 pl-4 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={
                        filteredProducts.length > 0 &&
                        selectedIds.length === filteredProducts.length
                      }
                      onChange={toggleSelectAll}
                      aria-label="Pilih semua produk"
                      className="rounded border-[#C8C0AB] text-[#165239]"
                    />
                  </th>
                )}
                <th className="py-3 px-3">Produk &amp; Mitra</th>
                <th className="py-3 px-3">Harga Normal / HPP</th>
                <th className="py-3 px-3">Promo &amp; Harga Anggota</th>
                <th className="py-3 px-3">Margin Sisa</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBDC] text-[12.5px]">
              {filteredProducts.map((prod) => {
                const cfg = discounts[prod.id];
                const hpp = getProductHpp(prod);
                const promoActive = Boolean(cfg?.enabled);
                const memberPrice = promoActive
                  ? computePromoPrice(prod.price, cfg.memberDiscountPct)
                  : prod.price;
                const marginPct = computeMarginPct(memberPrice, hpp);
                const lifecycle = cfg
                  ? getPromoLifecycleStatus(cfg.enabled, cfg.startDate, cfg.endDate)
                  : 'NONAKTIF';

                return (
                  <tr key={prod.id} className="hover:bg-[#FAF8F2]/60 transition-colors">
                    {!isReadOnly && (
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(prod.id)}
                          onChange={() => toggleSelectOne(prod.id)}
                          aria-label={`Pilih ${prod.name}`}
                          className="rounded border-[#C8C0AB] text-[#165239]"
                        />
                      </td>
                    )}
                    <td className="py-3 px-3">
                      <div className="font-medium text-[#18221D]">{prod.name}</div>
                      <div className="text-[11px] text-[#7A867E]">
                        {prod.supplier || 'Toko Fisik KOPKARSAI'} · {prod.unit}
                      </div>
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      <div className="text-[#18221D]">{formatCurrencyIDR(prod.price)}</div>
                      <div className="text-[11px] text-[#7A867E]">
                        HPP {formatCurrencyIDR(hpp)}
                      </div>
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      {cfg && cfg.enabled ? (
                        <div>
                          <div className="font-medium text-[#165239]">
                            {formatCurrencyIDR(memberPrice)}{' '}
                            <span className="text-[11px] text-[#B45309]">
                              (-{cfg.memberDiscountPct}%)
                            </span>
                          </div>
                          <div className="text-[11px] text-[#7A867E] truncate max-w-[200px]">
                            {cfg.promoName} · {cfg.promoType === 'FLASH_SALE' ? 'Flash Sale' : 'Reguler'}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11.5px] text-[#7A867E]">Tidak ada diskon aktif</span>
                      )}
                    </td>
                    <td className="py-3 px-3 tabular-nums">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-medium ${
                          marginPct <= 0
                            ? 'bg-[#FEE2E2] text-[#B91C1C]'
                            : marginPct < 10
                              ? 'bg-[#FEF3C7] text-[#B45309]'
                              : 'bg-[#EAF4EE] text-[#15803D]'
                        }`}
                      >
                        {marginPct}%
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-lg text-[11px] font-medium ${
                          lifecycle === 'AKTIF'
                            ? 'bg-[#EAF4EE] text-[#15803D]'
                            : lifecycle === 'TERJADWAL'
                              ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                              : lifecycle === 'BERAKHIR'
                                ? 'bg-[#FEF3C7] text-[#B45309]'
                                : 'bg-[#F3EFE2] text-[#7A867E]'
                        }`}
                      >
                        {lifecycle === 'AKTIF'
                          ? 'Aktif'
                          : lifecycle === 'TERJADWAL'
                            ? 'Terjadwal'
                            : lifecycle === 'BERAKHIR'
                              ? 'Berakhir'
                              : 'Nonaktif'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {!isReadOnly && (
                          <button
                            type="button"
                            onClick={() => handleToggleProductDiscount(prod)}
                            className="px-2.5 py-1 rounded-lg border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[11px] font-medium text-[#18221D] cursor-pointer"
                          >
                            {promoActive ? 'Matikan' : 'Aktifkan'}
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setDetailProduct(prod)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#EAF4EE] hover:bg-[#D4E7DA] text-[#165239] text-[11px] font-medium cursor-pointer"
                        >
                          <SlidersHorizontal className="w-3 h-3" />
                          <span>Atur</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal Detail Diskon per SKU */}
      {detailProduct && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-3 sm:p-5">
            <div className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#FAF7EE] rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 shadow-xl space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#EAE4D3]">
                <div>
                  <h3 className="text-[15px] font-medium text-[#18221D]">
                    Pengaturan Diskon — {detailProduct.name}
                  </h3>
                  <p className="text-[11.5px] text-[#7A867E]">
                    HPP {formatCurrencyIDR(getProductHpp(detailProduct))} · Harga Normal{' '}
                    {formatCurrencyIDR(detailProduct.price)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setDetailProduct(null)}
                  className="p-1.5 rounded-lg hover:bg-[#EAE4D3]/60 text-[#526058] cursor-pointer"
                  aria-label="Tutup pengaturan diskon"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <ProductDetailDiscountCard
                productId={detailProduct.id}
                productName={detailProduct.name}
                sellingPrice={detailProduct.price}
                isReadOnly={isReadOnly}
                actorName={actorName}
                actorRole={actorRole}
              />
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
};
