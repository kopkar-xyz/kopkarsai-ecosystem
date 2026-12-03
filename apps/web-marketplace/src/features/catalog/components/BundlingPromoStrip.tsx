import React, { useRef } from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Layers, Plus } from 'lucide-react';
import { FoodProduct } from '../../../types/food';

interface BundleShowcaseItem {
  id: string;
  name: string;
  kanjiName: string;
  itemsLabel: string;
  componentIds: string[];
  bundlePrice: number;
  normalTotal: number;
  image: string;
  secondaryImage: string;
}

const BUNDLES: BundleShowcaseItem[] = [
  {
    id: 'bundle-sarapan-hemat',
    name: 'Kombo Sarapan Pagi',
    kanjiName: '朝ごはんセット・お得',
    itemsLabel: 'Nagasari + Teh Melati Dingin',
    componentIds: ['nagasari', 'teh-melati-dingin'],
    bundlePrice: 4500,
    normalTotal: 6000,
    image: '/images/products/nagasari.jpg',
    secondaryImage: '/images/products/teh-kotak-melati.jpg',
  },
  {
    id: 'bundle-shift-sore',
    name: 'Kombo Lembur Shift B',
    kanjiName: '夜勤シフトセット・お得',
    itemsLabel: 'Roti Cokelat Pisang + Es Lemon Tea',
    componentIds: ['roti-cokelat-pisang', 'es-lemon-tea'],
    bundlePrice: 8000,
    normalTotal: 10000,
    image: '/images/products/roti-coklat-pisang.jpg',
    secondaryImage: '/images/products/teh-kotak-lemon.jpg',
  },
  {
    id: 'bundle-rehat-siang',
    name: 'Kombo Rehat Siang',
    kanjiName: '昼休みセット・お得',
    itemsLabel: 'Bakpao Kukus + Es Jagung Manis',
    componentIds: ['bakpao', 'es-jagung'],
    bundlePrice: 7000,
    normalTotal: 9000,
    image: '/images/products/bakpao.jpg',
    secondaryImage: '/images/products/es-jagung.jpg',
  },
];

interface BundlingPromoStripProps {
  allProducts: FoodProduct[];
  selectedId?: string;
  onSelectBundle?: (product: FoodProduct) => void;
  onOrderBundle: (product: FoodProduct, qty: number) => void;
}

export const BundlingPromoStrip: React.FC<BundlingPromoStripProps> = ({
  allProducts,
  selectedId,
  onSelectBundle,
  onOrderBundle,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  const scrollByCards = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 270, behavior: 'smooth' });
  };

  return (
    <section className="mt-2.5 mb-3 bg-white border border-[#EAE3D5] rounded-2xl p-3 sm:p-3.5 shadow-2xs select-none">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-2 mb-2.5 border-b border-[#F0EAE0]">
        <div className="flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-[#FFF8F9] border border-[#FCE4E9] text-[#83273B] flex items-center justify-center shrink-0">
            <Layers className="w-3.5 h-3.5" />
          </span>
          <div className="flex flex-wrap items-baseline gap-x-2">
            <h2 className="font-brush text-[15px] text-[#83273B] leading-tight">
              Paket Kombo Hemat
            </h2>
            <span className="text-[10.5px] text-[#665E60]">
              Klik kartu untuk detail · Klik + untuk ambil paket
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-[#FFF8F9] border border-[#FCE4E9] text-[#83273B] mr-1">
            {BUNDLES.length} Paket
          </span>
          <button
            type="button"
            onClick={() => scrollByCards(-1)}
            aria-label="Geser paket ke kiri"
            className="w-6 h-6 rounded-lg border border-[#EAE3D5] bg-[#FAF6F0] hover:bg-[#F1EAE0] text-[#1A1615] flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollByCards(1)}
            aria-label="Geser paket ke kanan"
            className="w-6 h-6 rounded-lg border border-[#EAE3D5] bg-[#FAF6F0] hover:bg-[#F1EAE0] text-[#1A1615] flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Compact Horizontal Scroll Strip (pas 3 card per halaman di desktop) */}
      <div
        ref={scrollRef}
        className="flex gap-3 overflow-x-auto pb-0.5 snap-x snap-mandatory scrollbar-none"
      >
        {BUNDLES.map((b) => {
          const components = b.componentIds
            .map((cid) => allProducts.find((p) => p.id === cid))
            .filter((p): p is FoodProduct => Boolean(p));
          const isOut = components.some((c) => (c.stock ?? 0) <= 0);
          const discountPct = Math.round(((b.normalTotal - b.bundlePrice) / b.normalTotal) * 100);
          const primaryImage = components[0]?.image || b.image;
          const secondaryImage = components[1]?.image || b.secondaryImage;
          const isSelected = selectedId === b.id;

          const asFoodProduct: FoodProduct = {
            id: b.id,
            name: b.name,
            kanjiName: b.kanjiName,
            category: 'jajanan',
            subCategory: 'manis',
            source: 'TOKO_FISIK',
            deliveryType: 'SAME_DAY',
            price: b.bundlePrice,
            originalPrice: b.normalTotal,
            discountBadge: `Hemat ${discountPct}%`,
            image: primaryImage,
            rating: 4.9,
            ratingCount: '120 ulasan',
            soldCount: '500+ paket',
            stock: isOut ? 0 : Math.min(...components.map((c) => c.stock ?? 10)),
            description: `Paket kombo berisi ${b.itemsLabel}. Hemat ${discountPct}% dari harga satuan normal.`,
            ingredients: b.itemsLabel,
          };

          return (
            <article
              key={b.id}
              onClick={() => onSelectBundle?.(asFoodProduct)}
              className={`group w-[260px] sm:w-[285px] lg:w-[calc((100%-24px)/3)] shrink-0 snap-start rounded-xl px-3.5 py-3 flex items-center gap-3 cursor-pointer transition-all ${
                isSelected
                  ? 'bg-[#FFF8F9] border-2 border-[#83273B] shadow-xs'
                  : 'bg-[#FAF6F0]/75 hover:bg-[#FAF6F0] border border-[#EAE3D5] hover:border-[#83273B]/40'
              }`}
            >
              {/* Compact Square Thumbnail */}
              <div className="relative w-14 h-14 rounded-lg bg-white border border-[#EAE3D5] overflow-hidden shrink-0">
                <img
                  src={primaryImage}
                  alt={b.name}
                  className="w-full h-full object-cover"
                  loading="lazy"
                />
                <span className="absolute top-0.5 left-0.5 text-[8.5px] font-bold px-1 py-0.2 rounded bg-[#F6CE2C] text-[#1A1615] leading-tight">
                  -{discountPct}%
                </span>
                <img
                  src={secondaryImage}
                  alt={b.itemsLabel}
                  className="w-5 h-5 rounded object-cover border border-white shadow-xs absolute bottom-0.5 right-0.5"
                  loading="lazy"
                />
              </div>

              {/* Compact Info */}
              <div className="min-w-0 flex-1 space-y-1">
                <h3
                  className={`font-brush font-normal text-[14px] leading-snug truncate ${
                    isSelected ? 'text-[#83273B]' : 'text-[#1A1615] group-hover:text-[#83273B]'
                  }`}
                >
                  {b.name}
                </h3>
                <p className="text-[11px] text-[#665E60] truncate leading-snug">
                  {b.itemsLabel}
                </p>
                <div className="flex items-baseline gap-1.5 pt-0.5 tabular-nums">
                  <span className="font-brush font-normal text-[14.5px] text-[#A9791C] leading-none">
                    Rp {b.bundlePrice.toLocaleString('id-ID')}
                  </span>
                  <span className="text-[10px] line-through text-[#8C827A] leading-none">
                    Rp {b.normalTotal.toLocaleString('id-ID')}
                  </span>
                </div>
              </div>

              {/* Quick Add Button */}
              <button
                type="button"
                disabled={isOut}
                onClick={(e) => {
                  e.stopPropagation();
                  onOrderBundle(asFoodProduct, 1);
                }}
                aria-label={isOut ? 'Paket habis' : `Ambil ${b.name}`}
                title={isOut ? 'Stok habis' : 'Ambil Paket'}
                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-all active:scale-95 disabled:bg-[#D5CECB] disabled:cursor-not-allowed ${
                  isSelected
                    ? 'bg-[#F4C63D] hover:bg-[#E5A812] text-[#1A1615]'
                    : 'bg-[#83273B] hover:bg-[#681E2E] text-white'
                }`}
              >
                {isSelected ? (
                  <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                ) : (
                  <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                )}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
};
