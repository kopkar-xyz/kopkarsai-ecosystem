import { CATALOG_PRODUCTS } from '../../products/data/catalogProductsData';
import { INITIAL_STO_ITEMS } from '../../sto/data/stoData';
import type { ProductItem } from '../../../components/ui/ProductCard';

export type PromoCampaignType = 'PROMO_TOKO' | 'PAKET_DISKON';
export type PaketDiskonMode = 'PERCENTAGE' | 'NOMINAL' | 'BUNDLE_PRICE';
export type CampaignStatus = 'SEDANG_BERJALAN' | 'AKAN_DATANG' | 'TELAH_BERAKHIR' | 'NONAKTIF';

export interface PromoTokoProductItem {
  productId: string;
  discountPrice: number;
  discountPct: number;
  promoStockLimit: number | null;
  purchaseLimit: number | null;
  enabled: boolean;
}

export interface PaketDiskonTier {
  minQty: number;
  value: number;
}

export interface PromoCampaign {
  id: string;
  type: PromoCampaignType;
  name: string;
  startAt: string; // YYYY-MM-DDTHH:mm
  endAt: string;   // YYYY-MM-DDTHH:mm
  isManuallyDisabled?: boolean;
  // Promo Toko
  products: PromoTokoProductItem[];
  // Paket Diskon
  paketMode?: PaketDiskonMode;
  paketTiers?: PaketDiskonTier[];
  paketPurchaseLimit?: number | null;
  paketProductIds?: string[];
  // Statistik performa (untuk tampilan & Rincian Data)
  stats: {
    sales: number;
    orders: number;
    unitsSold: number;
    buyers: number;
    dailySeries: Array<{ date: string; sales: number; unitsSold: number }>;
  };
}

const CAMPAIGNS_STORAGE_KEY = 'kopkar_shopee_promos_v1';

const SEED_CAMPAIGNS: PromoCampaign[] = [
  {
    id: 'cmp-toko-1',
    type: 'PROMO_TOKO',
    name: 'PROMO HEMAT SHIFT PAGI',
    startAt: '2026-12-01T07:00',
    endAt: '2026-12-31T17:00',
    products: [
      {
        productId: 'prod-01',
        discountPrice: 21000,
        discountPct: 16,
        promoStockLimit: 30,
        purchaseLimit: 2,
        enabled: true,
      },
      {
        productId: 'prod-04',
        discountPrice: 12000,
        discountPct: 20,
        promoStockLimit: 25,
        purchaseLimit: 2,
        enabled: true,
      },
    ],
    stats: {
      sales: 1425000,
      orders: 48,
      unitsSold: 75,
      buyers: 34,
      dailySeries: [
        { date: '01-12-2026', sales: 185000, unitsSold: 10 },
        { date: '02-12-2026', sales: 240000, unitsSold: 13 },
        { date: '03-12-2026', sales: 310000, unitsSold: 16 },
        { date: '04-12-2026', sales: 290000, unitsSold: 15 },
        { date: '05-12-2026', sales: 400000, unitsSold: 21 },
      ],
    },
  },
  {
    id: 'cmp-paket-1',
    type: 'PAKET_DISKON',
    name: 'PAKET HEMAT SARAPAN 2 ITEM',
    startAt: '2026-12-01T06:30',
    endAt: '2026-12-31T11:00',
    products: [],
    paketMode: 'PERCENTAGE',
    paketTiers: [{ minQty: 2, value: 15 }],
    paketPurchaseLimit: 2,
    paketProductIds: ['prod-03', 'prod-04'],
    stats: {
      sales: 765000,
      orders: 27,
      unitsSold: 54,
      buyers: 22,
      dailySeries: [
        { date: '01-12-2026', sales: 120000, unitsSold: 8 },
        { date: '02-12-2026', sales: 145000, unitsSold: 10 },
        { date: '03-12-2026', sales: 170000, unitsSold: 12 },
        { date: '04-12-2026', sales: 155000, unitsSold: 11 },
        { date: '05-12-2026', sales: 175000, unitsSold: 13 },
      ],
    },
  },
  {
    id: 'cmp-toko-2',
    type: 'PROMO_TOKO',
    name: 'PROMO AKHIR BULAN NOVEMBER',
    startAt: '2026-11-20T08:00',
    endAt: '2026-11-30T20:00',
    products: [
      {
        productId: 'prod-02',
        discountPrice: 13500,
        discountPct: 10,
        promoStockLimit: null,
        purchaseLimit: null,
        enabled: true,
      },
    ],
    stats: {
      sales: 540000,
      orders: 20,
      unitsSold: 40,
      buyers: 18,
      dailySeries: [
        { date: '26-11-2026', sales: 110000, unitsSold: 8 },
        { date: '27-11-2026', sales: 135000, unitsSold: 10 },
        { date: '28-11-2026', sales: 95000, unitsSold: 7 },
        { date: '29-11-2026', sales: 100000, unitsSold: 8 },
        { date: '30-11-2026', sales: 100000, unitsSold: 7 },
      ],
    },
  },
];

export function loadPromoCampaigns(): PromoCampaign[] {
  try {
    const raw = localStorage.getItem(CAMPAIGNS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // Ignore storage error
  }
  return SEED_CAMPAIGNS;
}

export function savePromoCampaigns(next: PromoCampaign[]): void {
  try {
    localStorage.setItem(CAMPAIGNS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
}

export function getCampaignStatus(
  campaign: PromoCampaign,
  nowIso = new Date().toISOString().slice(0, 16)
): CampaignStatus {
  if (campaign.isManuallyDisabled) return 'NONAKTIF';
  if (campaign.startAt && nowIso < campaign.startAt) return 'AKAN_DATANG';
  if (campaign.endAt && nowIso > campaign.endAt) return 'TELAH_BERAKHIR';
  return 'SEDANG_BERJALAN';
}

export function formatDateTimeLabel(iso: string): string {
  if (!iso) return '-';
  const [datePart, timePart] = iso.split('T');
  const [y, m, d] = (datePart || '').split('-');
  if (!y || !m || !d) return iso;
  return `${d}/${m}/${y} ${timePart || '00:00'}`;
}

export function getPromoSelectableProducts(): ProductItem[] {
  return CATALOG_PRODUCTS.filter((p) => p.productStatus !== 'KURASI');
}

export function getProductStockCount(product: ProductItem): number {
  const sto = INITIAL_STO_ITEMS.find(
    (s) =>
      s.productId === product.id ||
      s.productName.toLowerCase() === product.name.toLowerCase()
  );
  return sto?.qtyIncoming ?? product.stock;
}
