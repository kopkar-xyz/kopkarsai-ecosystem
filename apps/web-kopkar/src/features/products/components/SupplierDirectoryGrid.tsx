import React from 'react';
import { ArrowUpRight, FileSpreadsheet, Package, Plus, Star, Store, Users } from 'lucide-react';
import type { CatalogProductStatus, ProductItem } from '../../../components/ui/ProductCard';
import type { StoStockItem } from '../../sto/data/stoData';
import { formatCurrencyIDR } from '../../../lib/utils';

export interface SupplierSummaryCardData {
  supplierName: string;
  avatarUrl: string;
  isStoreOwned: boolean;
  units: Array<'SAI-B' | 'SAI-T'>;
  totalProducts: number;
  activeCount: number;
  curationCount: number;
  inactiveCount: number;
  poEligibleCount: number;
  totalStoUnits: number;
  categories: string[];
  avgRating: number;
  minPrice: number;
  maxPrice: number;
  previewProducts: Array<{ id: string; name: string; image?: string }>;
}

interface SupplierDirectoryGridProps {
  suppliers: SupplierSummaryCardData[];
  onSelectSupplier: (supplierName: string) => void;
  isAdmin?: boolean;
  onAddStoreProduct?: () => void;
  onBulkImport?: () => void;
}

const FALLBACK_IMAGE =
  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=300&auto=format&fit=crop&q=80';

const SUPPLIER_AVATAR_MAP: Record<string, string> = {
  'Dapur Oishi Mitra': '/images/suppliers/dapur-oishi.jpg',
  'Kedai Kopi Sahabat': '/images/suppliers/kedai-kopi.jpg',
  'Produk Toko': '/images/suppliers/produksi-sendiri.jpg',
  'Produksi Sendiri': '/images/suppliers/produksi-sendiri.jpg',
  'Toko Fisik KOPKARSAI': '/images/suppliers/produksi-sendiri.jpg',
  'Tani Makmur Sejahtera': '/images/suppliers/tani-makmur.jpg',
};

function getSupplierAvatar(supplierName: string, fallbackProductImage?: string): string | undefined {
  return SUPPLIER_AVATAR_MAP[supplierName] ?? fallbackProductImage;
}

const SUPPLIER_AVATARS: Record<string, string> = {
  'Dapur Oishi Mitra':
    'https://images.unsplash.com/photo-1577219491135-ce391730fb2c?w=240&auto=format&fit=crop&q=80',
  'Kedai Kopi Sahabat':
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=240&auto=format&fit=crop&q=80',
  'Produksi Sendiri':
    'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=240&auto=format&fit=crop&q=80',
  'Toko Fisik KOPKARSAI':
    'https://images.unsplash.com/photo-1556910103-1c02745aae4d?w=240&auto=format&fit=crop&q=80',
  'Tani Makmur Sejahtera':
    'https://images.unsplash.com/photo-1542838132-92c53300491e?w=240&auto=format&fit=crop&q=80',
};

export function isStoreProductGroup(supplierName: string): boolean {
  const lower = supplierName.toLowerCase();
  return (
    supplierName === 'Produk Toko' ||
    supplierName === 'Produksi Sendiri' ||
    lower.includes('toko') ||
    lower.includes('tani makmur')
  );
}

export function buildSupplierSummaries(
  products: ProductItem[],
  stoItems: StoStockItem[],
  getStatus: (p: ProductItem) => CatalogProductStatus
): SupplierSummaryCardData[] {
  const map = new Map<string, ProductItem[]>();
  products.forEach((p) => {
    const rawSup = p.supplier || 'Toko Fisik KOPKARSAI';
    const sup =
      isStoreProductGroup(rawSup) || p.productType === 'Sembako'
        ? 'Produk Toko'
        : rawSup;
    const list = map.get(sup) ?? [];
    list.push(p);
    map.set(sup, list);
  });

  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([supplierName, rawList]) => {
      const isStoreOwned =
        isStoreProductGroup(supplierName) ||
        rawList.every((p) => p.productType === 'Sembako');
      const list = isStoreOwned ? rawList : rawList.slice(0, 3);
      const units = Array.from(new Set(list.map((p) => p.unit))).sort();
      const activeCount = list.filter((p) => getStatus(p) === 'AKTIF').length;
      const curationCount = list.filter((p) => getStatus(p) === 'KURASI').length;
      const inactiveCount = list.filter((p) => getStatus(p) === 'NONAKTIF').length;
      const poEligibleCount = list.filter((p) => p.productType === 'Makanan Basah').length;
      const categories = Array.from(new Set(list.map((p) => p.productType)));

      const stoMatched = stoItems.filter((s) =>
        isStoreOwned
          ? isStoreProductGroup(s.supplierName) || s.productType === 'Sembako'
          : s.supplierName === supplierName
      );
      const totalStoUnits =
        stoMatched.length > 0
          ? stoMatched.reduce((sum, s) => sum + s.qtyIncoming, 0)
          : list.reduce((sum, p) => sum + p.stock, 0);

      const ratings = list.map((p) => p.rating ?? 4.8);
      const avgRating =
        ratings.length > 0
          ? Number((ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1))
          : 4.8;

      const prices = list.map((p) => p.price).filter((p) => p > 0);
      const minPrice = prices.length > 0 ? Math.min(...prices) : 0;
      const maxPrice = prices.length > 0 ? Math.max(...prices) : 0;

      const avatarUrl =
        SUPPLIER_AVATARS[supplierName] ??
        list.find((p) => p.image)?.image ??
        FALLBACK_IMAGE;

      return {
        supplierName,
        avatarUrl,
        isStoreOwned,
        units,
        totalProducts: list.length,
        activeCount,
        curationCount,
        inactiveCount,
        poEligibleCount,
        totalStoUnits,
        categories,
        avgRating,
        minPrice,
        maxPrice,
        previewProducts: list.slice(0, 3).map((p) => ({
          id: p.id,
          name: p.name,
          image: p.image,
        })),
      };
    })
    .sort((a, b) => Number(b.isStoreOwned) - Number(a.isStoreOwned));
}

export const SupplierDirectoryGrid: React.FC<SupplierDirectoryGridProps> = ({
  suppliers,
  onSelectSupplier,
  isAdmin = false,
  onAddStoreProduct,
  onBulkImport,
}) => {
  const storeOwnedSuppliers = suppliers.filter((s) => s.isStoreOwned);
  const externalSuppliers = suppliers.filter((s) => !s.isStoreOwned);

  if (suppliers.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-12 text-center text-[13px] text-[#7A867E]">
        Tidak ada produk toko atau mitra supplier yang cocok dengan filter atau pencarian.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Blok Atas — Produk Toko KOPKARSAI (Milik Sendiri) */}
      {storeOwnedSuppliers.length > 0 && (
        <section className="space-y-2.5">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-[#165239]" />
              <h3 className="text-[13.5px] font-medium text-[#18221D]">
                Produk Toko (Non-Konsinyasi)
              </h3>
            </div>
            <span className="text-[11px] text-[#7A867E]">
              Produk milik toko &amp; barang kering/sembako (termasuk beras) · bukan produk catering
            </span>
          </div>

          <div className="space-y-3">
            {storeOwnedSuppliers.map((sup) => {
              const hasBothUnits = sup.units.includes('SAI-B') && sup.units.includes('SAI-T');
              const unitBadgeLabel = hasBothUnits ? 'SAI-B & SAI-T' : sup.units.join(' · ');
              const avatarUrl = getSupplierAvatar(
                sup.supplierName,
                sup.previewProducts[0]?.image
              );

              return (
                <div
                  key={sup.supplierName}
                  className="bg-white rounded-2xl border border-[#B7DFC7] bg-gradient-to-r from-white via-white to-[#F7FBF8] p-4 sm:p-5 shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="relative w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden border border-[#EAE4D3] shrink-0 bg-[#FAF8F2]">
                      <img
                        src={avatarUrl || FALLBACK_IMAGE}
                        alt={sup.supplierName}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 left-1 right-1 text-center text-[9.5px] font-medium bg-[#165239]/85 text-white rounded-md py-0.5 truncate px-1">
                        {unitBadgeLabel}
                      </span>
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#EAF4EE] text-[#165239] text-[10.5px] font-medium">
                          <Store className="w-3 h-3" />
                          Produk Toko (Non-Konsinyasi)
                        </span>
                        <span className="text-[11px] text-[#7A867E] truncate">
                          {sup.categories.join(' · ')}
                        </span>
                      </div>

                      <h4 className="text-[16px] sm:text-[17px] font-medium text-[#18221D] truncate">
                        {sup.supplierName}
                      </h4>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#526058]">
                        <span>
                          <strong className="font-medium text-[#18221D] tabular-nums">{sup.totalProducts}</strong> SKU Toko
                        </span>
                        <span className="text-[#D5CEBC]">·</span>
                        <span>
                          <strong className="font-medium text-[#15803D] tabular-nums">{sup.activeCount}</strong> Aktif Etalase
                        </span>
                        <span className="text-[#D5CEBC]">·</span>
                        <span>
                          <strong className="font-medium text-[#165239] tabular-nums">{sup.totalStoUnits}</strong> unit stok
                        </span>
                      </div>

                      <div className="flex items-center gap-2 pt-0.5">
                        <div className="flex -space-x-1.5 shrink-0">
                          {sup.previewProducts.map((p) => (
                            <img
                              key={p.id}
                              src={p.image || FALLBACK_IMAGE}
                              alt={p.name}
                              loading="lazy"
                              className="w-5 h-5 rounded-full object-cover border border-white bg-[#F5F0E2]"
                            />
                          ))}
                        </div>
                        <span className="text-[11px] text-[#7A867E] truncate">
                          {sup.previewProducts.map((p) => p.name).join(', ')}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {isAdmin && onAddStoreProduct && (
                      <button
                        type="button"
                        onClick={onAddStoreProduct}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#F0EBDC] text-[#18221D] font-medium text-[12px] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5 text-[#165239]" />
                        <span>Tambah Produk Toko</span>
                      </button>
                    )}
                    {isAdmin && onBulkImport && (
                      <button
                        type="button"
                        onClick={onBulkImport}
                        className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[#18221D] font-medium text-[12px] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <FileSpreadsheet className="w-3.5 h-3.5 text-[#165239]" />
                        <span>Import Produk</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectSupplier(sup.supplierName)}
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white font-medium text-[12px] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Package className="w-3.5 h-3.5" />
                      <span>Kelola Produk Toko</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Blok Bawah — Produk Catering & Mitra (Konsinyasi / Makanan Basah) */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-[#165239]" />
            <h3 className="text-[13.5px] font-medium text-[#18221D]">
              Produk Catering (Konsinyasi) · {externalSuppliers.length} Mitra
            </h3>
          </div>
          <span className="text-[11px] text-[#7A867E]">
            Klik kartu mitra catering/makanan basah untuk melihat katalog &amp; status kurasi
          </span>
        </div>

        {externalSuppliers.length === 0 ? (
          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-8 text-center text-[13px] text-[#7A867E]">
            Tidak ada mitra catering yang cocok dengan filter atau pencarian.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {externalSuppliers.map((sup) => {
        const hasBothUnits = sup.units.includes('SAI-B') && sup.units.includes('SAI-T');
        const unitBadgeLabel = hasBothUnits ? 'SAI-B & SAI-T' : sup.units.join(' · ');
        const avatarUrl = getSupplierAvatar(
          sup.supplierName,
          sup.previewProducts[0]?.image
        );

        return (
          <article
            key={sup.supplierName}
            onClick={() => onSelectSupplier(sup.supplierName)}
            className="group bg-white rounded-2xl border border-[#EAE4D3] hover:border-[#165239]/55 overflow-hidden shadow-2xs hover:shadow-sm transition-all cursor-pointer select-none flex flex-col justify-between"
          >
            {/* 1. Banner Cover Mitra (Membedakan jelas dari Kartu Produk) */}
            <div>
              <div className="relative h-28 w-full bg-[#FAF8F2] overflow-hidden border-b border-[#EAE4D3]">
                <img
                  src={avatarUrl || FALLBACK_IMAGE}
                  alt={sup.supplierName}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/15 to-transparent"
                />

                {/* Tag Unit di Kanan Atas */}
                <span
                  className={`absolute top-2.5 right-2.5 px-2.5 py-0.5 rounded-lg border text-[10.5px] font-medium shadow-2xs ${
                    hasBothUnits
                      ? 'bg-white/95 border-[#BFDBFE] text-[#1D4ED8]'
                      : sup.units[0] === 'SAI-T'
                        ? 'bg-white/95 border-[#FDE68A] text-[#B45309]'
                        : 'bg-white/95 border-[#B7DFC7] text-[#165239]'
                  }`}
                >
                  {unitBadgeLabel}
                </span>

                {/* Jenis & Rating di Bawah Kiri Banner */}
                <div className="absolute bottom-2.5 left-3.5 right-3.5 flex items-center justify-between gap-2 text-white">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-medium bg-black/35 backdrop-blur-xs px-2.5 py-0.5 rounded-lg">
                    <Store className="w-3 h-3" />
                    <span>{sup.isStoreOwned ? 'Produk Toko (Non-Konsinyasi)' : 'Mitra Catering'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11.5px] font-medium bg-black/35 backdrop-blur-xs px-2 py-0.5 rounded-lg tabular-nums">
                    <Star className="w-3 h-3 fill-[#F2C94C] text-[#F2C94C]" />
                    {sup.avgRating.toFixed(1)}
                  </span>
                </div>
              </div>

              {/* 2. Nama Mitra, Kategori & Ringkasan Inline (Tanpa Kotak 3 Kolom) */}
              <div className="p-4 space-y-3">
                <div>
                  <h3 className="text-[15.5px] font-medium text-[#18221D] leading-snug truncate group-hover:text-[#165239] transition-colors">
                    {sup.supplierName}
                  </h3>
                  <p className="text-[11.5px] text-[#7A867E] truncate mt-0.5">
                    {sup.categories.join(' · ')}
                  </p>
                </div>

                {/* Daftar Singkat Ringkasan Angka */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] text-[#526058]">
                  <span>
                    <strong className="font-medium text-[#18221D] tabular-nums">{sup.totalProducts}</strong> Produk
                  </span>
                  <span className="text-[#D5CEBC]">·</span>
                  <span>
                    <strong className="font-medium text-[#B45309] tabular-nums">{sup.poEligibleCount}</strong> Produk PO
                  </span>
                  <span className="text-[#D5CEBC]">·</span>
                  <span>
                    <strong className="font-medium text-[#165239] tabular-nums">{sup.totalStoUnits}</strong> unit stok
                  </span>
                </div>

                {/* Strip Mini Produk + Kisaran Harga */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className="flex -space-x-1.5 shrink-0">
                      {sup.previewProducts.map((p) => (
                        <img
                          key={p.id}
                          src={p.image || FALLBACK_IMAGE}
                          alt={p.name}
                          loading="lazy"
                          className="w-6 h-6 rounded-full object-cover border border-white bg-[#F5F0E2]"
                        />
                      ))}
                    </div>
                    <span className="text-[11px] text-[#7A867E] truncate">
                      {sup.previewProducts.map((p) => p.name).join(', ')}
                    </span>
                  </div>
                  {sup.minPrice > 0 && (
                    <span className="text-[11px] font-medium text-[#165239] tabular-nums shrink-0">
                      {sup.minPrice === sup.maxPrice
                        ? formatCurrencyIDR(sup.minPrice)
                        : `${formatCurrencyIDR(sup.minPrice)}+`}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* 3. Footer: Status Breakdown + Tombol Buka */}
            <div className="px-4 py-3 bg-[#FAF8F2] border-t border-[#EAE4D3] flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px]">
                <span className="px-2 py-0.5 rounded-lg bg-[#EAF4EE] text-[#15803D] font-medium tabular-nums">
                  {sup.activeCount} Aktif
                </span>
                {sup.curationCount > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-[#FEF3C7] text-[#B45309] font-medium tabular-nums">
                    {sup.curationCount} Kurasi
                  </span>
                )}
                {sup.inactiveCount > 0 && (
                  <span className="px-2 py-0.5 rounded-lg bg-[#FEE2E2] text-[#B91C1C] font-medium tabular-nums">
                    {sup.inactiveCount} Nonaktif
                  </span>
                )}
              </div>

              <span className="inline-flex items-center gap-1 text-[12px] font-medium text-[#165239] group-hover:underline shrink-0">
                <Package className="w-3.5 h-3.5" />
                <span>Lihat Produk</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </span>
            </div>
          </article>
        );
      })}
          </div>
        )}
      </section>
    </div>
  );
};
