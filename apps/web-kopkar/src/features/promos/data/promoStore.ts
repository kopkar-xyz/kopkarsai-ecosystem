import { CATALOG_PRODUCTS } from '../../products/data/catalogProductsData';
import { INITIAL_STO_ITEMS } from '../../sto/data/stoData';
import type { ProductItem } from '../../../components/ui/ProductCard';
import type { BundleItem } from '../../products/components/ProductBundlingModal';
import type { DiscountVisibilityTarget } from '../../products/components/ProductDetailDiscountCard';

export interface StoredProductDiscount {
  enabled: boolean;
  promoType: 'REGULAR' | 'FLASH_SALE';
  promoName: string;
  visibleTo: DiscountVisibilityTarget;
  originalPrice: number;
  generalDiscountPct: number;
  memberDiscountPct: number;
  promoQuota: number;
  maxPerAccount: number;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
}

export type PromoLifecycleStatus = 'AKTIF' | 'TERJADWAL' | 'BERAKHIR' | 'NONAKTIF';

export const DISCOUNTS_STORAGE_KEY = 'kopkar_product_discounts_v1';
export const BUNDLES_STORAGE_KEY = 'kopkar_product_bundles_v1';

const DEFAULT_DISCOUNT_SEED: Record<string, StoredProductDiscount> = {
  'prod-01': {
    enabled: true,
    promoType: 'REGULAR',
    promoName: 'Promo Hemat Anggota Pagi',
    visibleTo: 'ALL',
    originalPrice: 25000,
    generalDiscountPct: 8,
    memberDiscountPct: 16,
    promoQuota: 30,
    maxPerAccount: 2,
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    startTime: '07:00',
    endTime: '17:00',
  },
  'prod-04': {
    enabled: true,
    promoType: 'FLASH_SALE',
    promoName: 'Flash Sale Ngopi Shift',
    visibleTo: 'MEMBER_ONLY',
    originalPrice: 15000,
    generalDiscountPct: 10,
    memberDiscountPct: 20,
    promoQuota: 25,
    maxPerAccount: 2,
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    startTime: '13:00',
    endTime: '16:00',
  },
};

export function loadAllDiscounts(): Record<string, StoredProductDiscount> {
  try {
    const raw = localStorage.getItem(DISCOUNTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, StoredProductDiscount>;
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
        return parsed;
      }
    }
  } catch {
    // Ignore storage read error
  }
  return DEFAULT_DISCOUNT_SEED;
}

export function saveAllDiscounts(next: Record<string, StoredProductDiscount>): void {
  try {
    localStorage.setItem(DISCOUNTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write error
  }
}

export function loadAllBundles(): BundleItem[] {
  try {
    const raw = localStorage.getItem(BUNDLES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Ignore storage read error
  }
  return [
    {
      id: 'bnd-1',
      name: 'Kombo Hemat Sarapan Pagi',
      productIds: ['prod-03', 'prod-04'],
      bundlePrice: 24000,
      normalTotal: 29000,
      quota: 25,
      maxPerAccount: 2,
      startDate: '2026-12-01',
      endDate: '2026-12-31',
      isActive: true,
      autoDisableOnEmpty: true,
    },
  ];
}

export function saveAllBundles(next: BundleItem[]): void {
  try {
    localStorage.setItem(BUNDLES_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage write error
  }
}

export function getProductHpp(product: ProductItem): number {
  const sto = INITIAL_STO_ITEMS.find(
    (s) =>
      s.productId === product.id ||
      s.productName.toLowerCase() === product.name.toLowerCase()
  );
  return sto?.hpp ?? Math.round(product.price * 0.8);
}

export function computePromoPrice(price: number, discountPct: number): number {
  const clamped = Math.max(0, Math.min(90, discountPct));
  return Math.round((price * (100 - clamped)) / 100);
}

export function computeMarginPct(sellingPrice: number, hpp: number): number {
  if (sellingPrice <= 0) return 0;
  return Math.round(((sellingPrice - hpp) / sellingPrice) * 100);
}

export function getPromoLifecycleStatus(
  enabled: boolean,
  startDate: string,
  endDate: string,
  todayIso = new Date().toISOString().slice(0, 10)
): PromoLifecycleStatus {
  if (!enabled) return 'NONAKTIF';
  if (startDate && todayIso < startDate) return 'TERJADWAL';
  if (endDate && todayIso > endDate) return 'BERAKHIR';
  return 'AKTIF';
}

export function getPromoCatalogProducts(): ProductItem[] {
  return CATALOG_PRODUCTS.filter((p) => p.productStatus !== 'KURASI');
}
