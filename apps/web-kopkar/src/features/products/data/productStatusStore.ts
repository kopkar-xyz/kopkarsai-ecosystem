import type { CatalogProductStatus, ProductItem } from '../../../components/ui/ProductCard';

const STATUS_KEY = 'kopkar_product_status_v1';
const CUSTOM_PRODUCTS_KEY = 'kopkar_custom_catalog_products_v1';
const INACTIVITY_KEY = 'kopkar_product_inactivity_v1';
const SANCTION_BLOCK_KEY = 'kopkar_product_sanction_block_v1';

const DEFAULT_INACTIVITY_DAYS: Record<string, number> = {
  'prod-09': 6,
  'prod-10': 24, // H-7 warning example (24/30 days)
};

export interface ProductSanctionBlock {
  type: 'CUTI' | 'BLACKLIST_PRODUK' | 'BLACKLIST_SUPPLIER';
  reason: string;
  decidedAt: string;
}

export function loadProductStatusMap(): Record<string, CatalogProductStatus> {
  try {
    const raw = localStorage.getItem(STATUS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, CatalogProductStatus>) : {};
  } catch {
    return {};
  }
}

export function saveProductStatus(productId: string, status: CatalogProductStatus): void {
  try {
    const map = loadProductStatusMap();
    map[productId] = status;
    localStorage.setItem(STATUS_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage write error
  }
}

export function loadProductInactivityMap(): Record<string, number> {
  try {
    const raw = localStorage.getItem(INACTIVITY_KEY);
    const parsed = raw ? (JSON.parse(raw) as Record<string, number>) : {};
    return { ...DEFAULT_INACTIVITY_DAYS, ...parsed };
  } catch {
    return { ...DEFAULT_INACTIVITY_DAYS };
  }
}

export function loadProductSanctionBlockMap(): Record<string, ProductSanctionBlock> {
  try {
    const raw = localStorage.getItem(SANCTION_BLOCK_KEY);
    return raw ? (JSON.parse(raw) as Record<string, ProductSanctionBlock>) : {};
  } catch {
    return {};
  }
}

export function saveProductSanctionBlock(productId: string, block: ProductSanctionBlock): void {
  try {
    const map = loadProductSanctionBlockMap();
    map[productId] = block;
    localStorage.setItem(SANCTION_BLOCK_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage write error
  }
}

export function loadCustomCatalogProducts(): ProductItem[] {
  try {
    const raw = localStorage.getItem(CUSTOM_PRODUCTS_KEY);
    return raw ? (JSON.parse(raw) as ProductItem[]) : [];
  } catch {
    return [];
  }
}

export function saveCustomCatalogProduct(item: ProductItem): void {
  try {
    const list = loadCustomCatalogProducts();
    localStorage.setItem(CUSTOM_PRODUCTS_KEY, JSON.stringify([item, ...list]));
  } catch {
    // Ignore storage write error
  }
}
