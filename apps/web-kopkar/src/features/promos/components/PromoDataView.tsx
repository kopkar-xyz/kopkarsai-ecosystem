import React, { useMemo, useState } from 'react';
import { ArrowLeft, ChevronRight, Download, HelpCircle } from 'lucide-react';
import type { ProductItem } from '../../../components/ui/ProductCard';
import { formatCurrencyIDR } from '../../../lib/utils';
import { exportToExcel } from '../../../lib/exportExcel';
import {
  formatDateTimeLabel,
  getCampaignStatus,
  type PromoCampaign,
} from '../data/promoCampaignStore';

interface PromoDataViewProps {
  campaign: PromoCampaign;
  products: ProductItem[];
  onBack: () => void;
  onOpenDetail: () => void;
}

type MetricKey = 'sales' | 'unitsSold' | 'orders' | 'buyers' | 'avgPerBuyer';

const METRIC_TOOLTIPS: Record<MetricKey, string> = {
  sales: 'Total nilai penjualan kotor dari pesanan yang menggunakan promosi ini.',
  unitsSold: 'Total kuantitas produk yang terjual selama periode promosi.',
  orders: 'Jumlah pesanan selesai yang menyertakan promosi ini.',
  buyers: 'Jumlah karyawan unik yang membeli produk promosi.',
  avgPerBuyer: 'Rata-rata nilai penjualan dibagi total pembeli unik.',
};

export const PromoDataView: React.FC<PromoDataViewProps> = ({
  campaign,
  products,
  onBack,
  onOpenDetail,
}) => {
  const [activeMetrics, setActiveMetrics] = useState<MetricKey[]>(['sales', 'unitsSold']);
  const status = getCampaignStatus(campaign);
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const avgPerBuyer =
    campaign.stats.buyers > 0
      ? Math.round(campaign.stats.sales / campaign.stats.buyers)
      : 0;

  const toggleMetric = (key: MetricKey) => {
    setActiveMetrics((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return prev.length >= 2 ? [prev[1], key] : [...prev, key];
    });
  };

  const productRows = useMemo(() => {
    if (campaign.type === 'PROMO_TOKO') {
      return campaign.products.map((item, idx) => {
        const prod = productMap.get(item.productId);
        const sold = Math.max(0, Math.round(campaign.stats.unitsSold / Math.max(1, campaign.products.length)));
        return {
          rank: idx + 1,
          name: prod?.name ?? item.productId,
          image: prod?.image,
          originalPrice: prod?.price ?? item.discountPrice,
          discountPct: item.discountPct,
          discountPrice: item.discountPrice,
          sold,
          sales: sold * item.discountPrice,
        };
      });
    }
    const ids = campaign.paketProductIds ?? [];
    return ids.map((id, idx) => {
      const prod = productMap.get(id);
      const sold = Math.max(0, Math.round(campaign.stats.unitsSold / Math.max(1, ids.length)));
      const price = prod?.price ?? 0;
      return {
        rank: idx + 1,
        name: prod?.name ?? id,
        image: prod?.image,
        originalPrice: price,
        discountPct: campaign.paketTiers?.[0]?.value ?? 0,
        discountPrice: price,
        sold,
        sales: sold * price,
      };
    });
  }, [campaign, productMap]);

  const handleDownload = () => {
    exportToExcel(
      `rincian_data_${campaign.name.toLowerCase().replace(/\s+/g, '_')}`,
      'Rincian Data Promosi',
      [
        { header: 'Peringkat', value: (r) => r.rank },
        { header: 'Produk', value: (r) => r.name },
        { header: 'Harga Awal (Rp)', value: (r) => r.originalPrice },
        { header: 'Diskon (%)', value: (r) => r.discountPct },
        { header: 'Harga Diskon (Rp)', value: (r) => r.discountPrice },
        { header: 'Produk Terjual', value: (r) => r.sold },
        { header: 'Penjualan (Rp)', value: (r) => r.sales },
      ],
      productRows
    );
  };

  // SVG chart coordinates
  const series = campaign.stats.dailySeries;
  const maxSales = Math.max(100000, ...series.map((d) => d.sales));
  const maxUnits = Math.max(10, ...series.map((d) => d.unitsSold));
  const width = 640;
  const height = 160;
  const padX = 28;
  const padY = 18;

  const buildPolyline = (values: number[], maxVal: number) =>
    values
      .map((v, i) => {
        const x =
          series.length <= 1
            ? width / 2
            : padX + (i / (series.length - 1)) * (width - padX * 2);
        const y = height - padY - (v / maxVal) * (height - padY * 2);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Breadcrumb */}
      <div className="flex items-center gap-1.5 text-[12px] text-[#7A867E]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1 text-[#165239] hover:underline font-medium cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Pusat Promosi</span>
        </button>
        <ChevronRight className="w-3.5 h-3.5" />
        <span>{campaign.type === 'PROMO_TOKO' ? 'Promo Toko' : 'Paket Diskon'}</span>
        <ChevronRight className="w-3.5 h-3.5" />
        <span className="text-[#18221D] font-medium">Rincian Data</span>
      </div>

      {/* Header Promosi */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-2.5 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="text-[18px] font-semibold text-[#18221D]">{campaign.name}</h2>
            <button
              type="button"
              onClick={onOpenDetail}
              className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#165239] hover:underline cursor-pointer"
            >
              <span>Rincian Promosi</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#EAF4EE] text-[12px] font-medium text-[#165239] cursor-pointer shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download Data</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-[#526058]">
          <span>
            Status:{' '}
            <span className="px-2 py-0.5 rounded-md bg-[#F3EFE2] text-[#18221D] font-medium text-[11px]">
              {status === 'SEDANG_BERJALAN'
                ? 'Sedang Berjalan'
                : status === 'AKAN_DATANG'
                  ? 'Akan Datang'
                  : status === 'TELAH_BERAKHIR'
                    ? 'Telah Berakhir'
                    : 'Nonaktif'}
            </span>
          </span>
          <span>
            Tipe Promosi:{' '}
            <strong className="font-medium text-[#18221D]">
              {campaign.type === 'PROMO_TOKO' ? 'Promo Toko' : 'Paket Diskon'}
            </strong>
          </span>
          <span>
            Periode: {formatDateTimeLabel(campaign.startAt)} —{' '}
            {formatDateTimeLabel(campaign.endAt)} (GMT+7)
          </span>
        </div>
      </div>

      {/* Kriteria Utama + Grafik */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="text-[15.5px] font-medium text-[#18221D]">Kriteria Utama</h3>
            <span className="text-[11.5px] text-[#7A867E]">
              (Periode Data: {formatDateTimeLabel(campaign.startAt)} -{' '}
              {formatDateTimeLabel(campaign.endAt)})
            </span>
          </div>
          <span className="text-[11.5px] text-[#7A867E]">
            Kriteria Dipilih {activeMetrics.length} / 2
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {(
            [
              { key: 'sales', label: 'Penjualan', value: formatCurrencyIDR(campaign.stats.sales) },
              { key: 'unitsSold', label: 'Produk Terjual', value: String(campaign.stats.unitsSold) },
              { key: 'orders', label: 'Pesanan', value: String(campaign.stats.orders) },
              { key: 'buyers', label: 'Total Pembeli', value: String(campaign.stats.buyers) },
              { key: 'avgPerBuyer', label: 'Penjualan per Pembeli', value: formatCurrencyIDR(avgPerBuyer) },
            ] as const
          ).map((m, idx) => {
            const selected = activeMetrics.includes(m.key);
            const accent = idx % 2 === 0 ? 'border-t-[#165239]' : 'border-t-[#D97706]';
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => toggleMetric(m.key)}
                className={`text-left rounded-xl border border-[#EAE4D3] p-3.5 transition-all cursor-pointer ${
                  selected
                    ? `border-t-2 ${accent} bg-[#FAF8F2]`
                    : 'bg-white hover:bg-[#FAF8F2]/60'
                }`}
              >
                <div className="flex items-center gap-1 text-[11.5px] text-[#526058]">
                  <span className="truncate">{m.label}</span>
                  <span title={METRIC_TOOLTIPS[m.key]} className="text-[#7A867E]">
                    <HelpCircle className="w-3.5 h-3.5" />
                  </span>
                </div>
                <div className="text-[20px] font-semibold text-[#18221D] mt-1 tabular-nums truncate">
                  {m.value}
                </div>
              </button>
            );
          })}
        </div>

        {/* Grafik SVG */}
        <div className="pt-2 space-y-2">
          <div className="flex items-center justify-between text-[12px]">
            <span className="font-medium text-[#18221D]">Grafik setiap Kriteria</span>
            <div className="flex items-center gap-4 text-[11.5px] text-[#526058]">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#165239]" /> Penjualan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" /> Produk Terjual
              </span>
            </div>
          </div>

          <div className="w-full overflow-x-auto">
            <svg viewBox={`0 0 ${width} ${height}`} className="w-full min-w-[460px] h-44">
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = height - padY - ratio * (height - padY * 2);
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    x2={width - padX}
                    y1={y}
                    y2={y}
                    stroke="#EAE4D3"
                    strokeDasharray="3 3"
                  />
                );
              })}
              <polyline
                fill="none"
                stroke="#165239"
                strokeWidth="2.5"
                points={buildPolyline(series.map((s) => s.sales), maxSales)}
              />
              <polyline
                fill="none"
                stroke="#D97706"
                strokeWidth="2.5"
                points={buildPolyline(series.map((s) => s.unitsSold), maxUnits)}
              />
              {series.map((s, i) => {
                const x =
                  series.length <= 1
                    ? width / 2
                    : padX + (i / (series.length - 1)) * (width - padX * 2);
                return (
                  <text
                    key={s.date}
                    x={x}
                    y={height - 2}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#7A867E"
                  >
                    {s.date}
                  </text>
                );
              })}
            </svg>
          </div>
        </div>
      </div>

      {/* Peringkat Produk */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-3 shadow-2xs">
        <h3 className="text-[15.5px] font-medium text-[#18221D]">Peringkat Produk</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11.5px] text-[#526058]">
              <tr>
                <th className="py-2.5 px-3 font-medium">Peringkat</th>
                <th className="py-2.5 px-3 font-medium">Produk</th>
                <th className="py-2.5 px-3 font-medium">Harga Awal</th>
                <th className="py-2.5 px-3 font-medium">Diskon</th>
                <th className="py-2.5 px-3 font-medium">Harga Diskon</th>
                <th className="py-2.5 px-3 font-medium">Produk Terjual</th>
                <th className="py-2.5 px-3 font-medium text-right">Penjualan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBDC]">
              {productRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#7A867E]">
                    Belum ada data penjualan produk untuk promosi ini.
                  </td>
                </tr>
              ) : (
                productRows.map((row) => (
                  <tr key={row.rank} className="hover:bg-[#FAF8F2]/60">
                    <td className="py-3 px-3 tabular-nums font-medium text-[#18221D]">
                      #{row.rank}
                    </td>
                    <td className="py-3 px-3 font-medium text-[#18221D]">{row.name}</td>
                    <td className="py-3 px-3 tabular-nums text-[#526058]">
                      {formatCurrencyIDR(row.originalPrice)}
                    </td>
                    <td className="py-3 px-3 tabular-nums text-[#B45309]">
                      {row.discountPct}%
                    </td>
                    <td className="py-3 px-3 tabular-nums text-[#165239] font-medium">
                      {formatCurrencyIDR(row.discountPrice)}
                    </td>
                    <td className="py-3 px-3 tabular-nums">{row.sold}</td>
                    <td className="py-3 px-3 tabular-nums text-right font-medium text-[#18221D]">
                      {formatCurrencyIDR(row.sales)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
