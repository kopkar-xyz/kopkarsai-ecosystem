export interface StoStockItem {
  productId: string;
  sku: string;
  productName: string;
  kanjiName?: string;
  supplierName: string;
  sourceType: 'TOKO_FISIK' | 'SUPPLIER_ACC';
  unit: 'SAI-B' | 'SAI-T';
  productType: 'Makanan Basah' | 'Makanan Ringan' | 'Minuman' | 'Sembako';
  subCategory?: 'manis' | 'gurih' | 'pedas' | 'dingin';
  image?: string;
  ingredients?: string[];
  isPerishable: boolean;
  hpp: number;
  originalPrice?: number;
  sellingPrice: number;
  discountPct?: number;
  qtyIncoming: number;
  openingStock?: number;
  satuan?: string;
  stockEtalase: number;
  stockIchibasai: number;
  soldKasirOffline?: number;
  soldOnline?: number;
  physicalRemaining: number;
  isStoRecorded: boolean;
  isRemainderReturned: boolean;
}

export interface StoHistoryRecord {
  id: string;
  date: string;
  recordedAt: string;
  productName: string;
  qtyIncoming: number;
  soldQty: number;
  physicalRemaining: number;
  supplierSettlement: number;
  handoverStatus?: 'BELUM_DIAMBIL' | 'SUDAH_DIAMBIL';
  supplierConfirmedAt?: string;
}

const STORAGE_KEY_ITEMS = 'kopkar_sto_items_v2';
const STORAGE_KEY_HISTORY = 'kopkar_sto_history_v1';

export const INITIAL_STO_ITEMS: StoStockItem[] = [
  {
    productId: 'nagasari',
    sku: 'KOP-JJS-001',
    productName: 'Nagasari',
    kanjiName: 'バナナ蒸し餅・ナガサリ',
    supplierName: 'Toko Fisik KOPKARSAI',
    sourceType: 'TOKO_FISIK',
    unit: 'SAI-B',
    productType: 'Makanan Basah',
    subCategory: 'manis',
    image: '/images/products/nagasari.jpg',
    ingredients: ['Tepung beras', 'Santan kelapa', 'Pisang raja', 'Gula pasir'],
    isPerishable: true,
    hpp: 1500,
    originalPrice: 2500,
    sellingPrice: 2000,
    discountPct: 20,
    qtyIncoming: 34,
    stockEtalase: 20,
    stockIchibasai: 14,
    soldKasirOffline: 6,
    soldOnline: 4,
    physicalRemaining: 24,
    isStoRecorded: false,
    isRemainderReturned: false,
  },
  {
    productId: 'prod-01',
    sku: 'SUP-MKB-001',
    productName: 'Nasi Kotak Ayam Bakar Madu',
    kanjiName: '特製照り焼きチキン弁当',
    supplierName: 'Dapur Oishi Mitra',
    sourceType: 'SUPPLIER_ACC',
    unit: 'SAI-B',
    productType: 'Makanan Basah',
    subCategory: 'gurih',
    image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=80',
    ingredients: ['Beras Pandan Wangi', 'Ayam Bakar Madu', 'Lalapan', 'Sambal'],
    isPerishable: true,
    hpp: 20000,
    sellingPrice: 25000,
    qtyIncoming: 42,
    stockEtalase: 24,
    stockIchibasai: 18,
    soldKasirOffline: 12,
    soldOnline: 8,
    physicalRemaining: 4,
    isStoRecorded: false,
    isRemainderReturned: false,
  },
  {
    productId: 'prod-02',
    sku: 'SUP-MKR-002',
    productName: 'Snack Box Rapat Tradisional',
    kanjiName: '和風会議スナックボックス',
    supplierName: 'Dapur Oishi Mitra',
    sourceType: 'SUPPLIER_ACC',
    unit: 'SAI-B',
    productType: 'Makanan Ringan',
    subCategory: 'gurih',
    image: 'https://images.unsplash.com/photo-1555244162-803834f70033?w=500&auto=format&fit=crop&q=80',
    ingredients: ['Risoles Rogout', 'Kue Lumpur', 'Lemper Ayam', 'Air Mineral'],
    isPerishable: true,
    hpp: 12000,
    sellingPrice: 15000,
    qtyIncoming: 60,
    stockEtalase: 35,
    stockIchibasai: 25,
    soldKasirOffline: 18,
    soldOnline: 10,
    physicalRemaining: 6,
    isStoRecorded: false,
    isRemainderReturned: false,
  },
  {
    productId: 'prod-04',
    sku: 'SUP-MNM-004',
    productName: 'Kopi Susu Gula Aren Botol 250ml',
    kanjiName: '黒糖ラテ・アイスコーヒー',
    supplierName: 'Kedai Kopi Sahabat',
    sourceType: 'SUPPLIER_ACC',
    unit: 'SAI-T',
    productType: 'Minuman',
    subCategory: 'dingin',
    image: 'https://images.unsplash.com/photo-1517256064527-09c73fc73e38?w=500&auto=format&fit=crop&q=80',
    ingredients: ['Espresso Arabika', 'Susu Segar', 'Gula Aren Organik'],
    isPerishable: true,
    hpp: 12000,
    sellingPrice: 15000,
    qtyIncoming: 54,
    stockEtalase: 30,
    stockIchibasai: 24,
    soldKasirOffline: 15,
    soldOnline: 9,
    physicalRemaining: 5,
    isStoRecorded: false,
    isRemainderReturned: false,
  },
  {
    productId: 'prod-07',
    sku: 'KOP-SMB-007',
    productName: 'Beras Pandan Wangi Kemasan 5kg',
    kanjiName: '厳選パンダン米 5kg',
    supplierName: 'Toko Fisik KOPKARSAI',
    sourceType: 'TOKO_FISIK',
    unit: 'SAI-B',
    productType: 'Sembako',
    image: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?w=500&auto=format&fit=crop&q=80',
    ingredients: ['Beras Pandan Wangi Pilihan'],
    isPerishable: false,
    hpp: 66000,
    sellingPrice: 74000,
    qtyIncoming: 30,
    stockEtalase: 20,
    stockIchibasai: 10,
    soldKasirOffline: 8,
    soldOnline: 4,
    physicalRemaining: 18,
    isStoRecorded: true,
    isRemainderReturned: false,
  },
];

export const INITIAL_STO_HISTORY: StoHistoryRecord[] = [
  {
    id: 'STO-20261125-01',
    date: '25 Nov 2026',
    recordedAt: '16:35 WIB',
    productName: 'Nasi Kotak Ayam Bakar Madu',
    qtyIncoming: 45,
    soldQty: 42,
    physicalRemaining: 3,
    supplierSettlement: 840000,
  },
  {
    id: 'STO-20261125-02',
    date: '25 Nov 2026',
    recordedAt: '16:40 WIB',
    productName: 'Kopi Susu Gula Aren Botol 250ml',
    qtyIncoming: 50,
    soldQty: 46,
    physicalRemaining: 4,
    supplierSettlement: 552000,
  },
];

export function loadStoItems(): StoStockItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ITEMS);
    if (!raw) return INITIAL_STO_ITEMS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : INITIAL_STO_ITEMS;
  } catch {
    return INITIAL_STO_ITEMS;
  }
}

export function saveStoItems(items: StoStockItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ITEMS, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoHistory(): StoHistoryRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_HISTORY);
    if (!raw) return INITIAL_STO_HISTORY;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : INITIAL_STO_HISTORY;
  } catch {
    return INITIAL_STO_HISTORY;
  }
}

export function saveStoHistory(records: StoHistoryRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_HISTORY, JSON.stringify(records));
  } catch {
    // Ignore storage quota errors
  }
}
