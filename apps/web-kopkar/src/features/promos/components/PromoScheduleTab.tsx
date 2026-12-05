import React, { useMemo, useState } from 'react';
import { CalendarClock, Layers, Power, Tag } from 'lucide-react';
import type { ProductItem } from '../../../components/ui/ProductCard';
import type { BundleItem } from '../../products/components/ProductBundlingModal';
import { formatCurrencyIDR } from '../../../lib/utils';
import {
  computePromoPrice,
  getPromoLifecycleStatus,
  type PromoLifecycleStatus,
  type StoredProductDiscount,
} from '../data/promoStore';

interface PromoScheduleTabProps {
  products: ProductItem[];
  discounts: Record<string, StoredProductDiscount>;
  bundles: BundleItem[];
  onToggleDiscount: (productId: string) => void;
  onToggleBundle: (bundleId: string) => void;
  isReadOnly?: boolean;
}

interface UnifiedPromoRow {
  id: string;
  kind: 'DISCOUNT' | 'BUNDLING';
  title: string;
  subtitle: string;
  benefitText: string;
  periodText: string;
  quotaText: string;
  status: PromoLifecycleStatus;
  enabled: boolean;
}

export const PromoScheduleTab: React.FC<PromoScheduleTabProps> = ({
  products,
  discounts,
  bundles,
  onToggleDiscount,
  onToggleBundle,
  isReadOnly = false,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | PromoLifecycleStatus>('ALL');
  const [kindFilter, setKindFilter] = useState<'ALL' | 'DISCOUNT' | 'BUNDLING'>('ALL');

  const rows = useMemo<UnifiedPromoRow[]>(() => {
    const discountRows: UnifiedPromoRow[] = Object.entries(discounts).map(
      ([productId, cfg]) => {
        const prod = products.find((p) => p.id === productId);
        const normal = prod?.price ?? cfg.originalPrice;
        const memberPrice = computePromoPrice(normal, cfg.memberDiscountPct);
        return {
          id: productId,
          kind: 'DISCOUNT',
          title: cfg.promoName || 'Promo Produk',
          subtitle: prod ? `${prod.name} (${prod.unit})` : productId,
          benefitText: `Anggota -${cfg.memberDiscountPct}% (${formatCurrencyIDR(memberPrice)})`,
          periodText: `${cfg.startDate} s/d ${cfg.endDate} · ${cfg.startTime}-${cfg.endTime}`,
          quotaText: `Kuota ${cfg.promoQuota} · Maks ${cfg.maxPerAccount}/akun`,
          status: getPromoLifecycleStatus(cfg.enabled, cfg.startDate, cfg.endDate),
          enabled: cfg.enabled,
        };
      }
    );

    const bundleRows: UnifiedPromoRow[] = bundles.map((b) => ({
      id: b.id,
      kind: 'BUNDLING',
      title: b.name,
      subtitle: `${b.productIds.length} produk dalam paket`,
      benefitText: `Paket ${formatCurrencyIDR(b.bundlePrice)} (Normal ${formatCurrencyIDR(b.normalTotal)})`,
      periodText: `${b.startDate} s/d ${b.endDate}`,
      quotaText: `Kuota ${b.quota} · Maks ${b.maxPerAccount}/akun`,
      status: getPromoLifecycleStatus(b.isActive, b.startDate, b.endDate),
      enabled: b.isActive,
    }));

    return [...discountRows, ...bundleRows];
  }, [discounts, bundles, products]);

  const filteredRows = useMemo(
    () =>
      rows.filter((r) => {
        if (statusFilter !== 'ALL' && r.status !== statusFilter) return false;
        if (kindFilter !== 'ALL' && r.kind !== kindFilter) return false;
        return true;
      }),
    [rows, statusFilter, kindFilter]
  );

  return (
    <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 space-y-4 shadow-2xs">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
        <div className="flex items-center gap-2">
          <CalendarClock className="w-4 h-4 text-[#165239]" />
          <h3 className="text-[14.5px] font-medium text-[#18221D]">
            Jadwal &amp; Riwayat Semua Promo ({filteredRows.length})
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={kindFilter}
            onChange={(e) =>
              setKindFilter(e.target.value as 'ALL' | 'DISCOUNT' | 'BUNDLING')
            }
            className="px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px]"
          >
            <option value="ALL">Semua Tipe Promo</option>
            <option value="DISCOUNT">Diskon Produk</option>
            <option value="BUNDLING">Paket Bundling</option>
          </select>

          <div className="flex flex-wrap gap-1">
            {(['ALL', 'AKTIF', 'TERJADWAL', 'BERAKHIR', 'NONAKTIF'] as const).map(
              (st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-medium cursor-pointer ${
                    statusFilter === st
                      ? 'bg-[#165239] text-white'
                      : 'bg-[#FAF8F2] text-[#526058] hover:text-[#18221D]'
                  }`}
                >
                  {st === 'ALL'
                    ? 'Semua'
                    : st.charAt(0) + st.slice(1).toLowerCase()}
                </button>
              )
            )}
          </div>
        </div>
      </div>

      {filteredRows.length === 0 ? (
        <div className="py-12 text-center text-[13px] text-[#7A867E]">
          Tidak ada jadwal promo pada filter ini.
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredRows.map((row) => (
            <div
              key={`${row.kind}-${row.id}`}
              className="rounded-xl border border-[#EAE4D3] p-3.5 bg-[#FAF8F2]/50 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10.5px] font-medium ${
                      row.kind === 'BUNDLING'
                        ? 'bg-[#FEF3C7] text-[#B45309]'
                        : 'bg-[#EAF4EE] text-[#165239]'
                    }`}
                  >
                    {row.kind === 'BUNDLING' ? (
                      <Layers className="w-3 h-3" />
                    ) : (
                      <Tag className="w-3 h-3" />
                    )}
                    {row.kind === 'BUNDLING' ? 'Bundling' : 'Diskon SKU'}
                  </span>

                  <span className="text-[13.5px] font-medium text-[#18221D]">
                    {row.title}
                  </span>

                  <span
                    className={`px-2 py-0.5 rounded-lg text-[10.5px] font-medium ${
                      row.status === 'AKTIF'
                        ? 'bg-[#EAF4EE] text-[#15803D]'
                        : row.status === 'TERJADWAL'
                          ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                          : row.status === 'BERAKHIR'
                            ? 'bg-[#FEF3C7] text-[#B45309]'
                            : 'bg-[#F3EFE2] text-[#7A867E]'
                    }`}
                  >
                    {row.status}
                  </span>
                </div>

                <div className="text-[12px] text-[#526058]">
                  {row.subtitle} ·{' '}
                  <strong className="font-medium text-[#165239]">{row.benefitText}</strong>
                </div>
                <div className="text-[11px] text-[#7A867E] tabular-nums">
                  {row.periodText} · {row.quotaText}
                </div>
              </div>

              {!isReadOnly && (
                <button
                  type="button"
                  onClick={() =>
                    row.kind === 'BUNDLING'
                      ? onToggleBundle(row.id)
                      : onToggleDiscount(row.id)
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[11.5px] font-medium text-[#18221D] cursor-pointer shrink-0"
                >
                  <Power className="w-3.5 h-3.5 text-[#165239]" />
                  <span>{row.enabled ? 'Nonaktifkan' : 'Aktifkan'}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
