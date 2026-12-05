import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Plus, Smartphone, Trash2 } from 'lucide-react';
import type { ProductItem } from '../../../components/ui/ProductCard';
import { formatCurrencyIDR } from '../../../lib/utils';
import type {
  PaketDiskonMode,
  PaketDiskonTier,
  PromoCampaign,
} from '../data/promoCampaignStore';
import { ProductPickerModal } from './ProductPickerModal';

interface PaketDiskonFormViewProps {
  initialCampaign?: PromoCampaign | null;
  products: ProductItem[];
  onCancel: () => void;
  onSave: (campaign: PromoCampaign) => void;
  isReadOnly?: boolean;
}

export const PaketDiskonFormView: React.FC<PaketDiskonFormViewProps> = ({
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
    initialCampaign?.endAt ?? '2026-12-31T20:00'
  );
  const [mode, setMode] = useState<PaketDiskonMode>(
    initialCampaign?.paketMode ?? 'PERCENTAGE'
  );
  const [tiers, setTiers] = useState<PaketDiskonTier[]>(
    initialCampaign?.paketTiers ?? [{ minQty: 2, value: 15 }]
  );
  const [purchaseLimit, setPurchaseLimit] = useState<string>(
    initialCampaign?.paketPurchaseLimit ? String(initialCampaign.paketPurchaseLimit) : ''
  );
  const [productIds, setProductIds] = useState<string[]>(
    initialCampaign?.paketProductIds ?? []
  );
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const selectedProducts = useMemo(
    () => products.filter((p) => productIds.includes(p.id)),
    [products, productIds]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isReadOnly || !name.trim() || productIds.length === 0) return;
    onSave({
      id: initialCampaign?.id ?? `cmp-paket-${Date.now()}`,
      type: 'PAKET_DISKON',
      name: name.trim(),
      startAt,
      endAt,
      isManuallyDisabled: initialCampaign?.isManuallyDisabled ?? false,
      products: [],
      paketMode: mode,
      paketTiers: tiers,
      paketPurchaseLimit:
        purchaseLimit.trim() === '' ? null : Math.max(1, Number(purchaseLimit) || 1),
      paketProductIds: productIds,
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

  const previewHeadline = useMemo(() => {
    const first = tiers[0] ?? { minQty: 2, value: 10 };
    if (mode === 'PERCENTAGE') return `Beli ${first.minQty} Diskon ${first.value}%`;
    if (mode === 'NOMINAL') return `Beli ${first.minQty} Potongan ${formatCurrencyIDR(first.value)}`;
    return `Paket ${first.minQty} Produk ${formatCurrencyIDR(first.value)}`;
  }, [mode, tiers]);

  return (
    <form onSubmit={handleSubmit} className="space-y-4 animate-fadeIn">
      {/* Breadcrumb */}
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
        <span>Paket Diskon</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[#18221D] font-medium">
          {initialCampaign ? 'Rincian Paket Diskon' : 'Buat Paket Diskon'}
        </span>
      </div>

      {/* Card 1: Informasi Dasar + Preview Mobile */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 shadow-2xs">
        <h3 className="text-[15.5px] font-medium text-[#18221D] mb-4">
          Informasi Dasar
        </h3>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start">
              <label className="sm:col-span-4 text-[12.5px] text-[#526058] sm:text-right pt-2">
                Nama Paket Diskon
              </label>
              <div className="sm:col-span-8 space-y-1">
                <div className="relative">
                  <input
                    type="text"
                    required
                    maxLength={25}
                    disabled={isReadOnly}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Input"
                    className="w-full h-10 pl-3 pr-12 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239]"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[11px] text-[#7A867E] tabular-nums">
                    {name.length}/25
                  </span>
                </div>
                <p className="text-[11px] text-[#7A867E]">
                  Nama Paket Diskon tidak akan ditampilkan ke Pembeli.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start">
              <label className="sm:col-span-4 text-[12.5px] text-[#526058] sm:text-right pt-2">
                Periode Paket Diskon
              </label>
              <div className="sm:col-span-8 flex flex-col sm:flex-row sm:items-center gap-2">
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
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start">
              <span className="sm:col-span-4 text-[12.5px] text-[#526058] sm:text-right pt-1">
                Jenis Paket Diskon
              </span>
              <div className="sm:col-span-8 space-y-2.5">
                {(
                  [
                    { id: 'PERCENTAGE', label: 'Persentase Diskon' },
                    { id: 'NOMINAL', label: 'Nominal Diskon' },
                    { id: 'BUNDLE_PRICE', label: 'Harga Paket Diskon' },
                  ] as const
                ).map((opt) => (
                  <div key={opt.id} className="space-y-2">
                    <label className="inline-flex items-center gap-2 text-[12.5px] font-medium text-[#18221D] cursor-pointer">
                      <input
                        type="radio"
                        name="paketMode"
                        disabled={isReadOnly}
                        checked={mode === opt.id}
                        onChange={() => {
                          setMode(opt.id);
                          setTiers([{ minQty: 2, value: opt.id === 'PERCENTAGE' ? 15 : 5000 }]);
                        }}
                        className="text-[#165239] focus:ring-[#165239]"
                      />
                      <span>{opt.label}</span>
                    </label>

                    {mode === opt.id && (
                      <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] p-3 space-y-2">
                        {tiers.map((tier, idx) => (
                          <div
                            key={idx}
                            className="flex flex-wrap items-center gap-2 text-[12px] text-[#526058]"
                          >
                            <span className="w-5 text-[11px] font-medium text-[#7A867E]">
                              {idx + 1}
                            </span>
                            <span>Pilih</span>
                            <input
                              type="number"
                              min={2}
                              disabled={isReadOnly}
                              value={tier.minQty}
                              onChange={(e) => {
                                const val = Math.max(2, Number(e.target.value) || 2);
                                setTiers((prev) =>
                                  prev.map((t, i) => (i === idx ? { ...t, minQty: val } : t))
                                );
                              }}
                              className="w-16 h-8 px-2 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
                            />
                            <span>
                              {opt.id === 'BUNDLE_PRICE' ? ', harga paket' : ', diskon'}
                            </span>
                            <div className="relative w-32">
                              <input
                                type="number"
                                min={1}
                                disabled={isReadOnly}
                                value={tier.value}
                                onChange={(e) => {
                                  const val = Math.max(1, Number(e.target.value) || 1);
                                  setTiers((prev) =>
                                    prev.map((t, i) => (i === idx ? { ...t, value: val } : t))
                                  );
                                }}
                                className="w-full h-8 pl-2.5 pr-14 rounded-lg border border-[#EAE4D3] bg-white text-[12px] tabular-nums"
                              />
                              <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-[#7A867E]">
                                {opt.id === 'PERCENTAGE' ? '%DISKON' : 'IDR'}
                              </span>
                            </div>
                            {tiers.length > 1 && !isReadOnly && (
                              <button
                                type="button"
                                onClick={() =>
                                  setTiers((prev) => prev.filter((_, i) => i !== idx))
                                }
                                className="text-[#B91C1C] hover:underline text-[11px] cursor-pointer"
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                        ))}

                        {tiers.length < 3 && !isReadOnly && (
                          <button
                            type="button"
                            onClick={() =>
                              setTiers((prev) => [
                                ...prev,
                                {
                                  minQty: (prev[prev.length - 1]?.minQty ?? 2) + 1,
                                  value: (prev[prev.length - 1]?.value ?? 10) + (opt.id === 'PERCENTAGE' ? 5 : 2000),
                                },
                              ])
                            }
                            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#165239] hover:underline cursor-pointer pt-1"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambah Tingkatan</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 sm:gap-4 items-start">
              <label className="sm:col-span-4 text-[12.5px] text-[#526058] sm:text-right pt-2">
                Batas Pembelian
              </label>
              <div className="sm:col-span-8 space-y-1">
                <input
                  type="number"
                  min={1}
                  disabled={isReadOnly}
                  value={purchaseLimit}
                  onChange={(e) => setPurchaseLimit(e.target.value)}
                  placeholder="Input"
                  className="w-full h-10 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12.5px] tabular-nums"
                />
                <p className="text-[11px] text-[#7A867E]">
                  Jumlah maks. Paket Diskon yang dapat dibeli Pembeli.
                </p>
              </div>
            </div>
          </div>

          {/* Pratinjau Mobile ala Shopee */}
          <div className="lg:col-span-4 flex justify-center">
            <div className="w-full max-w-[230px] rounded-2xl border-4 border-[#18221D] bg-[#FAF7EE] p-3 space-y-2.5 shadow-md">
              <div className="flex items-center justify-between text-[10px] text-[#526058]">
                <span className="inline-flex items-center gap-1 font-medium text-[#165239]">
                  <Smartphone className="w-3 h-3" /> Pratinjau Marketplace
                </span>
              </div>
              <div className="rounded-xl bg-white border border-[#EAE4D3] p-2.5 space-y-1.5">
                <div className="text-[10px] font-semibold uppercase tracking-wide text-[#B45309]">
                  Paket Diskon
                </div>
                <div className="text-[12px] font-medium text-[#18221D]">
                  {previewHeadline}
                </div>
                <div className="text-[10.5px] text-[#7A867E]">
                  {selectedProducts.length} produk terpilih
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Card 2: Produk Paket Diskon */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-3.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 className="text-[15.5px] font-medium text-[#18221D]">
              Produk Paket Diskon
            </h3>
            <p className="text-[12px] text-[#7A867E]">
              Mohon tambahkan produk di Paket Diskon ({selectedProducts.length} produk terpilih).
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

        {selectedProducts.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {selectedProducts.map((p) => (
              <div
                key={p.id}
                className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2]/60 p-3 flex items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={p.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100'}
                    alt={p.name}
                    className="w-10 h-10 rounded-lg object-cover border border-[#EAE4D3] shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-[12.5px] font-medium text-[#18221D] truncate">
                      {p.name}
                    </div>
                    <div className="text-[11px] text-[#165239] tabular-nums">
                      {formatCurrencyIDR(p.price)}
                    </div>
                  </div>
                </div>
                {!isReadOnly && (
                  <button
                    type="button"
                    onClick={() =>
                      setProductIds((prev) => prev.filter((id) => id !== p.id))
                    }
                    aria-label={`Hapus ${p.name}`}
                    className="p-1.5 rounded-lg hover:bg-[#FEF2F2] text-[#B91C1C] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center justify-end gap-2.5">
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
            disabled={!name.trim() || productIds.length === 0}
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
        alreadySelectedIds={productIds}
        onConfirm={setProductIds}
      />
    </form>
  );
};
