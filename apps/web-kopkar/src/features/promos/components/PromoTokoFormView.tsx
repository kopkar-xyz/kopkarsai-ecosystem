import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, HelpCircle, Plus, Trash2 } from 'lucide-react';
import type { ProductItem } from '../../../components/ui/ProductCard';
import { formatCurrencyIDR } from '../../../lib/utils';
import {
  getProductStockCount,
  type PromoCampaign,
  type PromoTokoProductItem,
} from '../data/promoCampaignStore';
import { ProductPickerModal } from './ProductPickerModal';

interface PromoTokoFormViewProps {
  initialCampaign?: PromoCampaign | null;
  products: ProductItem[];
  onCancel: () => void;
  onSave: (campaign: PromoCampaign) => void;
  isReadOnly?: boolean;
}

export const PromoTokoFormView: React.FC<PromoTokoFormViewProps> = ({
  initialCampaign,
  products,
  onCancel,
  onSave,
  isReadOnly = false,
}) => {
  const [name, setName] = useState(initialCampaign?.name ?? '');
  const [startAt, setStartAt] = useState(
    initialCampaign?.startAt ?? '2026-12-05T07:00'
  );
  const [endAt, setEndAt] = useState(
    initialCampaign?.endAt ?? '2026-12-31T17:00'
  );
  const [items, setItems] = useState<PromoTokoProductItem[]>(
    initialCampaign?.products ?? []
  );
  const [checkedIds, setCheckedIds] = useState<string[]>([]);
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  // Perubahan Massal state
  const [bulkPct, setBulkPct] = useState<string>('');
  const [bulkPromoStock, setBulkPromoStock] = useState<string>('');
  const [bulkPurchaseLimit, setBulkPurchaseLimit] = useState<string>('');

  const productMap = useMemo(
    () => new Map(products.map((p) => [p.id, p])),
    [products]
  );

  const handleConfirmPicker = (selectedIds: string[]) => {
    setItems((prev) => {
      const existingMap = new Map(prev.map((i) => [i.productId, i]));
      return selectedIds.map((id) => {
        const existing = existingMap.get(id);
        if (existing) return existing;
        const prod = productMap.get(id);
        return {
          productId: id,
          discountPrice: prod?.price ?? 0,
          discountPct: 0,
          promoStockLimit: null,
          purchaseLimit: null,
          enabled: true,
        };
      });
    });
  };

  const updateItemPrice = (productId: string, nextPrice: number) => {
    const prod = productMap.get(productId);
    const base = prod?.price ?? 0;
    const clampedPrice = Math.max(0, Math.min(base, nextPrice));
    const pct = base > 0 ? Math.round(((base - clampedPrice) / base) * 100) : 0;
    setItems((prev) =>
      prev.map((it) =>
        it.productId === productId
          ? { ...it, discountPrice: clampedPrice, discountPct: pct }
          : it
      )
    );
  };

  const updateItemPct = (productId: string, nextPct: number) => {
    const prod = productMap.get(productId);
    const base = prod?.price ?? 0;
    const clampedPct = Math.max(0, Math.min(90, nextPct));
    const price = Math.round((base * (100 - clampedPct)) / 100);
    setItems((prev) =>
      prev.map((it) =>
        it.productId === productId
          ? { ...it, discountPct: clampedPct, discountPrice: price }
          : it
      )
    );
  };

  const handleApplyMassChange = () => {
    const targetSet =
      checkedIds.length > 0
        ? new Set(checkedIds)
        : new Set(items.map((i) => i.productId));
    const parsedPct = bulkPct.trim() === '' ? null : Math.max(0, Math.min(90, Number(bulkPct) || 0));
    const parsedStock = bulkPromoStock.trim() === '' ? undefined : Math.max(1, Number(bulkPromoStock) || 1);
    const parsedLimit = bulkPurchaseLimit.trim() === '' ? undefined : Math.max(1, Number(bulkPurchaseLimit) || 1);

    setItems((prev) =>
      prev.map((it) => {
        if (!targetSet.has(it.productId)) return it;
        const prod = productMap.get(it.productId);
        const base = prod?.price ?? 0;
        const nextPct = parsedPct !== null ? parsedPct : it.discountPct;
        const nextPrice =
          parsedPct !== null ? Math.round((base * (100 - nextPct)) / 100) : it.discountPrice;
        return {
          ...it,
          discountPct: nextPct,
          discountPrice: nextPrice,
          promoStockLimit: parsedStock !== undefined ? parsedStock : it.promoStockLimit,
          purchaseLimit: parsedLimit !== undefined ? parsedLimit : it.purchaseLimit,
        };
      })
    );
  };

  const handleDeleteSelected = () => {
    if (checkedIds.length === 0) return;
    setItems((prev) => prev.filter((i) => !checkedIds.includes(i.productId)));
    setCheckedIds([]);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !name.trim() || items.length === 0) return;
    onSave({
      id: initialCampaign?.id ?? `cmp-toko-${Date.now()}`,
      type: 'PROMO_TOKO',
      name: name.trim(),
      startAt,
      endAt,
      isManuallyDisabled: initialCampaign?.isManuallyDisabled ?? false,
      products: items,
      stats: initialCampaign?.stats ?? {
        sales: 0,
        orders: 0,
        unitsSold: 0,
        buyers: 0,
        dailySeries: [
          { date: startAt.slice(0, 10).split('-').reverse().join('-'), sales: 0, unitsSold: 0 },
        ],
      },
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-fadeIn">
      {/* Breadcrumb */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] text-[#7A867E]">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex items-center gap-1 text-[#165239] hover:underline font-medium cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Pusat Promosi</span>
          </button>
          <ChevronRight className="w-3.5 h-3.5" />
          <span>Promo Toko</span>
          <ChevronRight className="w-3.5 h-3.5" />
          <span className="text-[#18221D] font-medium">
            {initialCampaign ? 'Rincian Promo Toko' : 'Buat Promo Toko'}
          </span>
        </div>
      </div>

      {/* Card 1: Informasi Dasar */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-4 shadow-2xs">
        <h3 className="text-[15.5px] font-medium text-[#18221D]">Informasi Dasar</h3>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-start">
          <label className="md:col-span-3 text-[12.5px] text-[#526058] md:text-right pt-2">
            Nama Promo Toko
          </label>
          <div className="md:col-span-6 space-y-1">
            <div className="relative">
              <input
                type="text"
                required
                maxLength={150}
                disabled={isReadOnly}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: PROMO HEMAT SHIFT PAGI"
                className="w-full h-10 pl-3 pr-14 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239]"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#7A867E] tabular-nums">
                {name.length}/150
              </span>
            </div>
            <p className="text-[11px] text-[#7A867E]">
              Nama Promo Toko tidak diperlihatkan ke Pembeli.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-2 md:gap-4 items-start">
          <label className="md:col-span-3 text-[12.5px] text-[#526058] md:text-right pt-2">
            Periode Promo Toko
          </label>
          <div className="md:col-span-7 space-y-1">
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <input
                type="datetime-local"
                required
                disabled={isReadOnly}
                value={startAt}
                onChange={(e) => setStartAt(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px] text-[#18221D]"
              />
              <span className="text-[#7A867E] hidden sm:inline">—</span>
              <input
                type="datetime-local"
                required
                disabled={isReadOnly}
                value={endAt}
                onChange={(e) => setEndAt(e.target.value)}
                className="h-10 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px] text-[#18221D]"
              />
            </div>
            <p className="text-[11px] text-[#7A867E]">
              Periode Promo harus kurang dari 180 hari.
            </p>
          </div>
        </div>
      </div>

      {/* Card 2: Produk dalam Promo Toko */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-[15.5px] font-medium text-[#18221D]">
              Produk dalam Promo Toko
            </h3>
            <p className="text-[12px] text-[#7A867E]">
              Tambahkan produk ke dalam Promo Toko dan atur harga diskon ({items.length} total produk)
            </p>
          </div>
          {!isReadOnly && (
            <button
              type="button"
              onClick={() => setIsPickerOpen(true)}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-[#165239] text-[#165239] hover:bg-[#EAF4EE] text-[12.5px] font-medium cursor-pointer shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Produk</span>
            </button>
          )}
        </div>

        {/* Perubahan Massal Bar */}
        {items.length > 0 && !isReadOnly && (
          <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] p-3.5 grid grid-cols-1 lg:grid-cols-12 gap-3 items-end">
            <div className="lg:col-span-3">
              <div className="text-[12.5px] font-medium text-[#18221D]">Perubahan massal</div>
              <div className="text-[11px] text-[#7A867E]">
                {checkedIds.length > 0
                  ? `${checkedIds.length} produk dipilih`
                  : 'Terapkan ke semua produk'}
              </div>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[11px] text-[#526058]">Diskon</span>
              <div className="relative">
                <input
                  type="number"
                  min={0}
                  max={90}
                  value={bulkPct}
                  onChange={(e) => setBulkPct(e.target.value)}
                  placeholder="0"
                  className="w-full h-9 pl-2.5 pr-14 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
                />
                <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#7A867E]">
                  %DISKON
                </span>
              </div>
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[11px] text-[#526058]">Stok Promosi</span>
              <input
                type="number"
                min={1}
                value={bulkPromoStock}
                onChange={(e) => setBulkPromoStock(e.target.value)}
                placeholder="Tidak ada batas"
                className="w-full h-9 px-2.5 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
              />
            </div>

            <div className="lg:col-span-2 space-y-1">
              <span className="text-[11px] text-[#526058]">Batas Pembelian</span>
              <input
                type="number"
                min={1}
                value={bulkPurchaseLimit}
                onChange={(e) => setBulkPurchaseLimit(e.target.value)}
                placeholder="Tidak ada batas"
                className="w-full h-9 px-2.5 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
              />
            </div>

            <div className="lg:col-span-3 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={handleApplyMassChange}
                className="px-3.5 py-2 rounded-lg border border-[#EAE4D3] bg-white hover:bg-[#EAF4EE] text-[12px] font-medium text-[#165239] cursor-pointer"
              >
                Ubah Semua
              </button>
              <button
                type="button"
                disabled={checkedIds.length === 0}
                onClick={handleDeleteSelected}
                className="px-3.5 py-2 rounded-lg border border-[#FECACA] bg-white hover:bg-[#FEF2F2] disabled:opacity-45 text-[12px] font-medium text-[#B91C1C] cursor-pointer"
              >
                Hapus
              </button>
            </div>
          </div>
        )}

        {/* Tabel Produk dalam Promo Toko */}
        {items.length > 0 && (
          <div className="overflow-x-auto border border-[#EAE4D3] rounded-xl">
            <table className="w-full text-left border-collapse text-[12px]">
              <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11px] text-[#526058]">
                <tr>
                  {!isReadOnly && (
                    <th className="py-2.5 pl-3 pr-2 w-8">
                      <input
                        type="checkbox"
                        checked={
                          items.length > 0 && checkedIds.length === items.length
                        }
                        onChange={() =>
                          setCheckedIds(
                            checkedIds.length === items.length
                              ? []
                              : items.map((i) => i.productId)
                          )
                        }
                        className="rounded border-[#C8C0AB] text-[#165239]"
                      />
                    </th>
                  )}
                  <th className="py-2.5 px-3 font-medium">Nama Produk</th>
                  <th className="py-2.5 px-3 font-medium">Harga Awal</th>
                  <th className="py-2.5 px-3 font-medium">Harga Diskon</th>
                  <th className="py-2.5 px-3 font-medium">Diskon</th>
                  <th className="py-2.5 px-3 font-medium">
                    <span className="inline-flex items-center gap-1" title="Total stok produk tersedia">
                      Stok <HelpCircle className="w-3 h-3 text-[#7A867E]" />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 font-medium">
                    <span className="inline-flex items-center gap-1" title="Kuota stok khusus promo">
                      Stok Promosi <HelpCircle className="w-3 h-3 text-[#7A867E]" />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 font-medium">
                    <span className="inline-flex items-center gap-1" title="Maksimal pembelian per karyawan">
                      Batas Pembelian <HelpCircle className="w-3 h-3 text-[#7A867E]" />
                    </span>
                  </th>
                  <th className="py-2.5 px-3 font-medium">Aktifkan / Nonaktifkan</th>
                  {!isReadOnly && <th className="py-2.5 px-3 font-medium text-right">Aksi</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBDC]">
                {items.map((it) => {
                  const prod = productMap.get(it.productId);
                  if (!prod) return null;
                  const totalStock = getProductStockCount(prod);
                  const checked = checkedIds.includes(it.productId);

                  return (
                    <tr key={it.productId} className="hover:bg-[#FAF8F2]/50">
                      {!isReadOnly && (
                        <td className="py-3 pl-3 pr-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setCheckedIds((prev) =>
                                prev.includes(it.productId)
                                  ? prev.filter((x) => x !== it.productId)
                                  : [...prev, it.productId]
                              )
                            }
                            className="rounded border-[#C8C0AB] text-[#165239]"
                          />
                        </td>
                      )}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={prod.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100'}
                            alt={prod.name}
                            className="w-9 h-9 rounded-lg object-cover border border-[#EAE4D3] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-[#18221D] truncate max-w-[180px]">
                              {prod.name}
                            </div>
                            <div className="text-[10.5px] text-[#7A867E]">
                              {prod.supplier || 'Toko Fisik KOPKARSAI'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[#526058] whitespace-nowrap">
                        {formatCurrencyIDR(prod.price)}
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <div className="relative w-28">
                            <span className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[11px] text-[#7A867E]">
                              Rp
                            </span>
                            <input
                              type="number"
                              min={0}
                              max={prod.price}
                              disabled={isReadOnly}
                              value={it.discountPrice}
                              onChange={(e) =>
                                updateItemPrice(it.productId, Number(e.target.value) || 0)
                              }
                              className="w-full h-8 pl-7 pr-2 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
                            />
                          </div>
                          <span className="text-[10px] font-medium text-[#7A867E]">OR</span>
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="relative w-24">
                          <input
                            type="number"
                            min={0}
                            max={90}
                            disabled={isReadOnly}
                            value={it.discountPct}
                            onChange={(e) =>
                              updateItemPct(it.productId, Number(e.target.value) || 0)
                            }
                            className="w-full h-8 pl-2 pr-14 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[9.5px] text-[#7A867E]">
                            %DISKON
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[#18221D]">{totalStock}</td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min={1}
                          disabled={isReadOnly}
                          value={it.promoStockLimit ?? ''}
                          placeholder="Tidak ada batas"
                          onChange={(e) => {
                            const val = e.target.value === '' ? null : Math.max(1, Number(e.target.value) || 1);
                            setItems((prev) =>
                              prev.map((row) =>
                                row.productId === it.productId
                                  ? { ...row, promoStockLimit: val }
                                  : row
                              )
                            );
                          }}
                          className="w-28 h-8 px-2 rounded-lg border border-[#EAE4D3] bg-white text-[11.5px] tabular-nums"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <input
                          type="number"
                          min={1}
                          disabled={isReadOnly}
                          value={it.purchaseLimit ?? ''}
                          placeholder="Tidak ada batas"
                          onChange={(e) => {
                            const val = e.target.value === '' ? null : Math.max(1, Number(e.target.value) || 1);
                            setItems((prev) =>
                              prev.map((row) =>
                                row.productId === it.productId
                                  ? { ...row, purchaseLimit: val }
                                  : row
                              )
                            );
                          }}
                          className="w-28 h-8 px-2 rounded-lg border border-[#EAE4D3] bg-white text-[11.5px] tabular-nums"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <button
                          type="button"
                          disabled={isReadOnly}
                          onClick={() =>
                            setItems((prev) =>
                              prev.map((row) =>
                                row.productId === it.productId
                                  ? { ...row, enabled: !row.enabled }
                                  : row
                              )
                            )
                          }
                          aria-label={`Toggle ${prod.name}`}
                          className={`w-10 h-5.5 rounded-full transition-colors p-0.5 cursor-pointer ${
                            it.enabled ? 'bg-[#165239]' : 'bg-[#D5CEBC]'
                          }`}
                        >
                          <div
                            className={`w-4.5 h-4.5 rounded-full bg-white shadow-2xs transition-transform ${
                              it.enabled ? 'translate-x-4.5' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </td>
                      {!isReadOnly && (
                        <td className="py-3 px-3 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setItems((prev) =>
                                prev.filter((row) => row.productId !== it.productId)
                              )
                            }
                            className="text-[#165239] hover:text-[#B91C1C] font-medium inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Footer Action */}
      <div className="flex items-center justify-end gap-2.5 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="px-5 py-2.5 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[12.5px] font-medium text-[#526058] cursor-pointer"
        >
          Batal
        </button>
        {!isReadOnly && (
          <button
            type="submit"
            disabled={!name.trim() || items.length === 0}
            className="px-6 py-2.5 rounded-xl bg-[#165239] hover:bg-[#11402c] disabled:opacity-45 text-white text-[12.5px] font-medium cursor-pointer"
          >
            Konfirmasi
          </button>
        )}
      </div>

      <ProductPickerModal
        isOpen={isPickerOpen}
        onClose={() => setIsPickerOpen(false)}
        products={products}
        alreadySelectedIds={items.map((i) => i.productId)}
        onConfirm={handleConfirmPicker}
      />
    </form>
  );
};
