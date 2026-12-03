import React from 'react';
import { Power, Star, Store } from 'lucide-react';
import type { CatalogProductStatus } from '../../../components/ui/ProductCard';
import { formatCurrencyIDR } from '../../../lib/utils';

interface ProductDetailHeroCardProps {
  name: string;
  categoryTag: string;
  supplierName: string;
  price: number;
  hpp: number;
  stockLabel: string;
  stockSublabel: string;
  ratingLabel: string;
  reviewCountLabel: string;
  productStatus: CatalogProductStatus;
  isReadOnly?: boolean;
  image?: string;
  onToggleActive?: () => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80';

export const ProductDetailHeroCard: React.FC<ProductDetailHeroCardProps> = ({
  name,
  categoryTag,
  supplierName,
  price,
  hpp,
  stockLabel,
  stockSublabel,
  ratingLabel,
  reviewCountLabel,
  productStatus,
  isReadOnly = false,
  image,
  onToggleActive,
}) => {
  const isActive = productStatus === 'AKTIF';
  const isCuration = productStatus === 'KURASI';

  const statusBadge = isActive
    ? { label: 'Aktif Etalase', cls: 'bg-[#EAF4EE] border-[#B7DFC7] text-[#15803D]' }
    : isCuration
      ? { label: 'Proses Kurasi', cls: 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]' }
      : { label: 'Nonaktif', cls: 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]' };

  return (
    <div className="bg-white border border-[#EAE4D3] rounded-2xl p-4 sm:p-5 shadow-2xs select-none">
      <div className="flex flex-col md:flex-row gap-5 items-stretch">
        <div className="w-full md:w-[240px] aspect-[4/3] rounded-xl overflow-hidden bg-[#FAF8F2] border border-[#EAE4D3] shrink-0">
          <img
            src={image || FALLBACK_IMAGE}
            alt={name}
            className={`w-full h-full object-cover ${isActive ? '' : 'opacity-80 grayscale-[25%]'}`}
            loading="lazy"
          />
        </div>

        <div className="flex-1 flex flex-col justify-between space-y-3.5 min-w-0">
          <div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <span className="text-[11.5px] font-normal text-[#7A867E]">{categoryTag}</span>
              <span
                className={`px-2.5 py-0.5 rounded-lg border text-[11px] font-medium ${statusBadge.cls}`}
              >
                {statusBadge.label}
              </span>
            </div>

            <h2 className="text-[20px] sm:text-[22px] font-medium text-[#18221D] leading-snug mt-1">
              {name}
            </h2>

            <div className="flex items-center gap-1.5 text-[12px] text-[#526058] mt-1">
              <Store className="w-3.5 h-3.5 text-[#165239] shrink-0" />
              <span>{supplierName}</span>
            </div>
          </div>

          <div className="rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EAE4D3]">
            <div className="px-3.5 py-2.5">
              <span className="text-[11px] text-[#7A867E] block">Harga Etalase</span>
              <span className="text-[15px] font-medium text-[#165239] block mt-0.5 tabular-nums">
                {formatCurrencyIDR(price)}
              </span>
            </div>
            <div className="px-3.5 py-2.5">
              <span className="text-[11px] text-[#7A867E] block">HPP Mitra</span>
              <span className="text-[15px] font-medium text-[#18221D] block mt-0.5 tabular-nums">
                {formatCurrencyIDR(hpp)}
              </span>
            </div>
            <div className="px-3.5 py-2.5">
              <span className="text-[11px] text-[#7A867E] block">Stok (STO)</span>
              <span className="text-[15px] font-medium text-[#18221D] block mt-0.5 tabular-nums">
                {stockLabel}
              </span>
              <span className="text-[10.5px] text-[#7A867E] block">{stockSublabel}</span>
            </div>
            <div className="px-3.5 py-2.5">
              <span className="text-[11px] text-[#7A867E] block">Rating Pembeli</span>
              <div className="flex items-center gap-1 mt-0.5 text-[#18221D] font-medium text-[15px] tabular-nums">
                <Star size={13} className="fill-[#F2C94C] text-[#F2C94C]" />
                <span>{ratingLabel}</span>
              </div>
              <span className="text-[10.5px] text-[#7A867E] block">{reviewCountLabel}</span>
            </div>
          </div>

          {!isReadOnly && !isCuration && (
            <div className="px-3.5 py-2.5 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-[12px] text-[#526058]">
                <Power className="w-3.5 h-3.5 text-[#165239]" />
                <span>
                  {isActive
                    ? 'Produk aktif tampil di Marketplace & kasir toko.'
                    : 'Produk disembunyikan sementara dari etalase.'}
                </span>
              </div>
              <button
                type="button"
                onClick={onToggleActive}
                className="px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[11.5px] font-medium text-[#18221D] cursor-pointer transition-colors"
              >
                {isActive ? 'Nonaktifkan Produk' : 'Aktifkan Produk'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
