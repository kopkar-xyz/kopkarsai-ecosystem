import React from 'react';
import { ArrowUpRight, SlidersHorizontal, Store } from 'lucide-react';
import type { CatalogProductStatus, ProductItem } from '../../../components/ui/ProductCard';
import { formatCurrencyIDR } from '../../../lib/utils';

interface ProductCatalogPreviewCardProps {
  product: ProductItem | null;
  hpp: number;
  status: CatalogProductStatus;
  ingredients: string[];
  canManage: boolean;
  onOpenDetail: () => void;
  onOpenSto: () => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=600&auto=format&fit=crop&q=80';

export const ProductCatalogPreviewCard: React.FC<ProductCatalogPreviewCardProps> = ({
  product,
  hpp,
  status,
  ingredients,
  canManage,
  onOpenDetail,
  onOpenSto,
}) => {
  if (!product) {
    return (
      <aside className="bg-white rounded-2xl border border-[#EAE4D3] p-6 text-center text-[12.5px] text-[#7A867E] shadow-2xs">
        Pilih salah satu produk untuk melihat pratinjau lengkap.
      </aside>
    );
  }

  const marginAmount = Math.max(0, product.price - hpp);
  const marginPct = product.price > 0 ? Math.round((marginAmount / product.price) * 100) : 0;

  return (
    <aside className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 space-y-4 shadow-2xs xl:sticky xl:top-4 select-none">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#526058]">
          <Store className="w-4 h-4 text-[#165239]" />
          <span>Pratinjau Produk Mitra</span>
        </div>
        <span
          className={`px-2 py-0.5 rounded-lg border text-[10.5px] font-medium ${
            status === 'AKTIF'
              ? 'bg-[#EAF4EE] border-[#B7DFC7] text-[#15803D]'
              : status === 'KURASI'
                ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]'
                : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]'
          }`}
        >
          {status}
        </span>
      </div>

      {/* Product Image */}
      <div className="aspect-[16/10] w-full rounded-xl overflow-hidden bg-[#FAF8F2] border border-[#EAE4D3]">
        <img
          src={product.image || FALLBACK_IMAGE}
          alt={product.name}
          className="w-full h-full object-cover"
        />
      </div>

      {/* Title & Supplier */}
      <div>
        <h3 className="text-[16px] font-medium text-[#18221D] leading-snug">{product.name}</h3>
        <p className="text-[12px] text-[#7A867E] mt-0.5">
          {product.supplier || 'Toko Fisik KOPKARSAI'} · {product.unit}
        </p>
      </div>

      {/* Financial Box: HPP, Harga Jual, Margin */}
      <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] p-3.5 space-y-2 text-[12.5px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#7A867E]">HPP Mitra</span>
          <span className="font-medium text-[#18221D] tabular-nums">{formatCurrencyIDR(hpp)}</span>
        </div>
        <div className="flex items-center justify-between gap-2">
          <span className="text-[#7A867E]">Harga Jual Etalase</span>
          <span className="font-medium text-[#165239] tabular-nums">
            {formatCurrencyIDR(product.price)}
          </span>
        </div>
        <div className="pt-2 border-t border-[#EAE4D3] flex items-center justify-between gap-2">
          <span className="text-[#7A867E]">Margin Koperasi</span>
          <span className="font-medium text-[#15803D] tabular-nums">
            {formatCurrencyIDR(marginAmount)} ({marginPct}%)
          </span>
        </div>
      </div>

      {/* Komposisi Utama */}
      {ingredients.length > 0 && (
        <div className="space-y-1.5">
          <div className="text-[11px] font-medium text-[#7A867E]">Komposisi Utama</div>
          <div className="flex flex-wrap gap-1.5">
            {ingredients.map((ing) => (
              <span
                key={ing}
                className="px-2.5 py-1 rounded-lg bg-[#FAF8F2] border border-[#EAE4D3] text-[11px] text-[#526058]"
              >
                {ing}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="space-y-2 pt-1">
        <button
          type="button"
          onClick={onOpenDetail}
          className="w-full h-10 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <span>{canManage ? 'Buka Detail & Atur Produk' : 'Lihat Detail Produk'}</span>
          <ArrowUpRight className="w-4 h-4" />
        </button>

        <button
          type="button"
          onClick={onOpenSto}
          className="w-full h-10 px-4 rounded-xl bg-white hover:bg-[#FAF7EE] border border-[#EAE4D3] text-[#18221D] text-[12.5px] font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#165239]" />
          <span>{canManage ? 'Kelola Stok di Stok & STO' : 'Pantau Stok di Stok & STO'}</span>
        </button>
      </div>
    </aside>
  );
};
