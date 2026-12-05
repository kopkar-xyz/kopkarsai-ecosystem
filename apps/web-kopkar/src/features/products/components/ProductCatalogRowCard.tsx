import React from 'react';
import { ArrowUpRight, Star, Store } from 'lucide-react';
import type { CatalogProductStatus, ProductItem } from '../../../components/ui/ProductCard';
import type { ProductSanctionBlock } from '../data/productStatusStore';
import { formatCurrencyIDR } from '../../../lib/utils';

interface ProductCatalogRowCardProps {
  product: ProductItem;
  stoQty: number;
  marginPct: number;
  status: CatalogProductStatus;
  inactivityDays?: number;
  sanctionBlock?: ProductSanctionBlock;
  isSelected: boolean;
  canManage: boolean;
  layout?: 'grid' | 'horizontal';
  onSelectPreview: () => void;
  onOpenDetail: () => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=80';

function getUnitLabel(prod: ProductItem): string {
  if (prod.category === 'Sembako') return prod.unit === 'SAI-B' ? 'sak' : 'pouch';
  if (prod.category === 'Minuman') {
    if (prod.name.includes('Botol')) return 'botol';
    if (prod.name.includes('Susu')) return 'kotak';
    return 'gelas';
  }
  if (prod.name.includes('Box')) return 'box';
  if (prod.name.includes('Roti')) return 'pcs';
  return 'porsi';
}

export const ProductCatalogRowCard: React.FC<ProductCatalogRowCardProps> = ({
  product,
  stoQty,
  marginPct,
  status,
  inactivityDays = 0,
  sanctionBlock,
  isSelected,
  canManage,
  layout = 'grid',
  onSelectPreview,
  onOpenDetail,
}) => {
  const statusBadge =
    status === 'AKTIF'
      ? { label: 'Aktif Etalase', cls: 'bg-[#EAF4EE] text-[#15803D]' }
      : status === 'KURASI'
        ? { label: 'Proses Kurasi', cls: 'bg-[#FEF3C7] text-[#B45309]' }
        : { label: 'Nonaktif', cls: 'bg-[#FEE2E2] text-[#B91C1C]' };

  const isMuted = status !== 'AKTIF';

  if (layout === 'horizontal') {
    return (
      <article
        onClick={onSelectPreview}
        className={`rounded-2xl border p-4 transition-all cursor-pointer select-none shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
          isSelected
            ? 'bg-white border-[#165239] ring-1 ring-[#165239]/15'
            : 'bg-white border-[#EAE4D3] hover:border-[#165239]/40'
        }`}
      >
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <img
            src={product.image || FALLBACK_IMAGE}
            alt={product.name}
            loading="lazy"
            className={`w-20 h-20 sm:w-24 sm:h-24 rounded-xl object-cover border border-[#EAE4D3] shrink-0 bg-[#FAF8F2] ${
              isMuted ? 'opacity-75 grayscale-[25%]' : ''
            }`}
          />

          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10.5px] font-medium uppercase tracking-wider text-[#7A867E]">
                {product.productType}
              </span>
              <span className="px-2 py-0.5 rounded-md bg-[#FAF8F2] border border-[#EAE4D3] text-[10.5px] font-medium text-[#526058]">
                {product.unit}
              </span>
              <span className="text-[11px] text-[#7A867E] tabular-nums">
                · {product.productType === 'Makanan Basah' ? '06:00 - 07:30 WIB' : 'Tersedia Harian'}
              </span>
            </div>

            <h3 className="text-[14.5px] sm:text-[15px] font-medium text-[#18221D] leading-snug truncate">
              {product.name}
            </h3>

            <div className="flex items-center gap-1.5 text-[11.5px] text-[#7A867E] truncate">
              <Store className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{product.supplier || 'Toko Fisik KOPKARSAI'}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium ${statusBadge.cls}`}>
                {statusBadge.label}
              </span>
              {sanctionBlock ? (
                <span className="px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#FEE2E2] text-[#B91C1C]">
                  {sanctionBlock.type === 'CUTI'
                    ? 'Sedang Cuti'
                    : sanctionBlock.type === 'BLACKLIST_SUPPLIER'
                      ? 'Supplier Blacklist'
                      : 'Produk Blacklist'}
                </span>
              ) : inactivityDays >= 30 ? (
                <span className="px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#FEE2E2] text-[#B91C1C]">
                  Delisted (30 hari)
                </span>
              ) : inactivityDays >= 23 ? (
                <span className="px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#FEF3C7] text-[#B45309]">
                  Peringatan H-{Math.max(1, 30 - inactivityDays)} ({inactivityDays}/30 hr)
                </span>
              ) : null}
              <span className="text-[11px] text-[#7A867E] tabular-nums">Margin {marginPct}%</span>
            </div>
          </div>
        </div>

        <div className="sm:w-72 shrink-0 flex flex-col justify-between gap-2.5">
          <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] grid grid-cols-3 divide-x divide-[#EAE4D3] py-2 text-center">
            <div className="px-2">
              <div className="text-[10px] text-[#7A867E]">Harga Jual</div>
              <div className="text-[12px] font-medium text-[#165239] tabular-nums mt-0.5">
                {formatCurrencyIDR(product.price)}
              </div>
            </div>
            <div className="px-2">
              <div className="text-[10px] text-[#7A867E]">Stok</div>
              <div className="text-[12px] font-medium text-[#18221D] tabular-nums mt-0.5">
                {stoQty} {getUnitLabel(product)}
              </div>
            </div>
            <div className="px-2">
              <div className="text-[10px] text-[#7A867E]">Rating</div>
              <div className="text-[12px] font-medium text-[#18221D] tabular-nums mt-0.5 inline-flex items-center justify-center gap-1">
                <Star className="w-3 h-3 fill-[#F2C94C] text-[#F2C94C]" />
                <span>{(product.rating ?? 4.8).toFixed(1)}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-1.5">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectPreview();
              }}
              className={`px-3 py-1.5 rounded-xl border text-[11.5px] font-medium cursor-pointer transition-colors ${
                isSelected
                  ? 'bg-[#EAF4EE] border-[#B7DFC7] text-[#165239]'
                  : 'bg-white border-[#EAE4D3] text-[#526058] hover:bg-[#FAF7EE]'
              }`}
            >
              Pratinjau
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenDetail();
              }}
              className="px-3.5 py-1.5 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
            >
              <span>{canManage ? 'Kelola' : 'Detail'}</span>
              <ArrowUpRight className="w-3 h-3" />
            </button>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article
      onClick={onSelectPreview}
      className={`rounded-2xl border p-4 space-y-3.5 transition-all cursor-pointer select-none shadow-2xs ${
        isSelected
          ? 'bg-white border-[#165239] ring-1 ring-[#165239]/15'
          : 'bg-white border-[#EAE4D3] hover:border-[#165239]/40'
      }`}
    >
      {/* 1. Header: Thumbnail + Category/Name/Supplier/Status + Unit Badge */}
      <div className="flex items-start gap-3">
        <img
          src={product.image || FALLBACK_IMAGE}
          alt={product.name}
          loading="lazy"
          className={`w-14 h-14 rounded-xl object-cover border border-[#EAE4D3] shrink-0 bg-[#FAF8F2] ${
            isMuted ? 'opacity-75 grayscale-[25%]' : ''
          }`}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10.5px] font-medium uppercase tracking-wider text-[#7A867E] truncate">
              {product.productType}
            </span>
            <span className="px-2 py-0.5 rounded-lg bg-[#FAF8F2] border border-[#EAE4D3] text-[10.5px] font-medium text-[#526058] shrink-0">
              {product.unit}
            </span>
          </div>

          <h3 className="text-[13.5px] font-medium text-[#18221D] leading-snug truncate mt-0.5">
            {product.name}
          </h3>

          <div className="flex items-center gap-1 text-[11px] text-[#7A867E] mt-0.5 truncate">
            <Store className="w-3 h-3 shrink-0" />
            <span className="truncate">{product.supplier || 'Toko Fisik KOPKARSAI'}</span>
          </div>

          <div className="flex flex-wrap items-center gap-2 mt-1.5">
            <span className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium ${statusBadge.cls}`}>
              {statusBadge.label}
            </span>
            {sanctionBlock ? (
              <span className="px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#FEE2E2] text-[#B91C1C]">
                {sanctionBlock.type === 'CUTI'
                  ? 'Sedang Cuti'
                  : sanctionBlock.type === 'BLACKLIST_SUPPLIER'
                    ? 'Supplier Blacklist'
                    : 'Produk Blacklist'}
              </span>
            ) : inactivityDays >= 30 ? (
              <span className="px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#FEE2E2] text-[#B91C1C]">
                Delisted (30 hari)
              </span>
            ) : inactivityDays >= 23 ? (
              <span className="px-2 py-0.5 rounded-md text-[10.5px] font-medium bg-[#FEF3C7] text-[#B45309]">
                Peringatan H-{Math.max(1, 30 - inactivityDays)} ({inactivityDays}/30 hr)
              </span>
            ) : null}
            <span className="text-[11px] text-[#7A867E] tabular-nums">Margin {marginPct}%</span>
          </div>
        </div>
      </div>

      {/* 2. Middle 3-Column Metric Box */}
      <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] grid grid-cols-3 divide-x divide-[#EAE4D3] py-2.5 text-center">
        <div className="px-2">
          <div className="text-[10.5px] text-[#7A867E]">Harga Jual</div>
          <div className="text-[12.5px] font-medium text-[#165239] tabular-nums mt-0.5">
            {formatCurrencyIDR(product.price)}
          </div>
        </div>
        <div className="px-2">
          <div className="text-[10.5px] text-[#7A867E]">Stok</div>
          <div className="text-[12.5px] font-medium text-[#18221D] tabular-nums mt-0.5">
            {stoQty} {getUnitLabel(product)}
          </div>
        </div>
        <div className="px-2">
          <div className="text-[10.5px] text-[#7A867E]">Rating</div>
          <div className="text-[12.5px] font-medium text-[#18221D] tabular-nums mt-0.5 inline-flex items-center justify-center gap-1">
            <Star className="w-3 h-3 fill-[#F2C94C] text-[#F2C94C]" />
            <span>{(product.rating ?? 4.8).toFixed(1)}</span>
          </div>
        </div>
      </div>

      {/* 3. Footer: Status/Window + Pratinjau & Kelola/Detail */}
      <div className="flex items-center justify-between gap-2 pt-0.5">
        <span className="text-[11px] text-[#7A867E] tabular-nums truncate">
          {product.productType === 'Makanan Basah' ? '06:00 - 07:30 WIB' : 'Tersedia Harian'}
        </span>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelectPreview();
            }}
            className={`px-3 py-1.5 rounded-xl border text-[11.5px] font-medium cursor-pointer transition-colors ${
              isSelected
                ? 'bg-[#EAF4EE] border-[#B7DFC7] text-[#165239]'
                : 'bg-white border-[#EAE4D3] text-[#526058] hover:bg-[#FAF7EE]'
            }`}
          >
            Pratinjau
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpenDetail();
            }}
            className="px-3 py-1.5 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[11.5px] font-medium inline-flex items-center gap-1 cursor-pointer transition-colors"
          >
            <span>{canManage ? 'Kelola' : 'Detail'}</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>
    </article>
  );
};
