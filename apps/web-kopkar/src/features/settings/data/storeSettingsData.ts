export interface StoreFaqItem {
  id: string;
  category: 'Memesan' | 'Pembayaran' | 'Pengambilan' | 'Kasir';
  question: string;
  answer: string;
  targetRole?: 'ALL' | 'CUSTOMER' | 'CASHIER';
}

export interface StoreOperationalConfig {
  openingTime: string;
  closingTime: string;
  poQuotaThreshold: string;
  poCutoffTime: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  piketPhone: string;
  counterLocation: string;
}

export interface ReceiptSettingsConfig {
  cooperativeName: string;
  outletName: string;
  address: string;
  phone: string;
  logoText: string;
  headerText: string;
  footerText: string;
  thankYouText: string;
  extraInfo: string;
  invoicePrefix: string;
  paperWidth: '58mm' | '80mm' | 'A4';
  showLogo: boolean;
  showCustomerInfo: boolean;
  maskCustomerNik: boolean;
  showQrCode: boolean;
  pickupGuide: string;
}

export const DEFAULT_RECEIPT_SETTINGS: ReceiptSettingsConfig = {
  cooperativeName: 'KOPERASI KARYAWAN PT SAI',
  outletName: 'Gerai Utama Lantai 2 (SAI-B & SAI-T)',
  address: 'Kawasan Industri Ngoro Blok B-12, Mojokerto',
  phone: '0812-3456-7890',
  logoText: 'KOPKARSAI',
  headerText: 'E-NOTA RESMI TRANSAKSI KOPERASI',
  footerText: 'Simpan struk sebagai bukti pengambilan sah di counter koperasi.',
  thankYouText: 'Terima kasih telah berbelanja di KOPKARSAI!',
  extraInfo: 'Pembelian non-tunai terverifikasi QRIS KOPKARSAI.',
  invoicePrefix: 'INV/SAI/',
  paperWidth: '80mm',
  showLogo: true,
  showCustomerInfo: true,
  maskCustomerNik: true,
  showQrCode: true,
  pickupGuide: 'Tunjukkan QR Code ini ke petugas kasir Counter Lantai 2.',
};

export const DEFAULT_STORE_CONFIG: StoreOperationalConfig = {
  openingTime: '07:00',
  closingTime: '17:00',
  poQuotaThreshold: '20',
  poCutoffTime: '15:00',
  bankName: 'Bank Mandiri',
  accountNumber: '123-00-4567890-1',
  accountHolder: 'KOPKARSAI',
  piketPhone: '0812-3456-7890',
  counterLocation: 'Counter Lantai 2, Gedung Serbaguna SAI',
};

export const INITIAL_STORE_FAQS: StoreFaqItem[] = [
  {
    id: 'faq-001',
    category: 'Memesan',
    question: 'Bagaimana cara memesan?',
    answer: 'Pilih produk dari etalase (Same-day atau PO), masukkan ke keranjang, pilih metode serah, lalu checkout.',
    targetRole: 'CUSTOMER',
  },
  {
    id: 'faq-002',
    category: 'Pembayaran',
    question: 'Bagaimana cara membayar?',
    answer: 'Seluruh pembayaran dilakukan melalui QRIS KOPKARSAI (unggah bukti bayar QRIS saat checkout).',
    targetRole: 'CUSTOMER',
  },
  {
    id: 'faq-003',
    category: 'Pengambilan',
    question: 'Bagaimana mengambil pesanan?',
    answer: 'Tunjukkan E-Nota & kode QR dari menu Pesanan Saya kepada petugas kasir Lantai 2.',
    targetRole: 'CUSTOMER',
  },
  {
    id: 'faq-004',
    category: 'Kasir',
    question: 'Barang di rak ternyata habis?',
    answer: 'Klik tombol Stok Habis? pada item untuk menawarkan substitusi menu setara atau mencatat refund.',
    targetRole: 'CASHIER',
  },
  {
    id: 'faq-005',
    category: 'Kasir',
    question: 'Mengapa pesanan GA ada di atas?',
    answer: 'Pesanan General Affairs (GA Priority) diprioritaskan paling atas untuk kebutuhan rapat manajemen.',
    targetRole: 'CASHIER',
  },
];

const CONFIG_KEY = 'kopkar_store_settings_v1';
const FAQ_KEY = 'kopkar_store_faqs_v1';
const RECEIPT_KEY = 'kopkar_receipt_settings_v1';

export function loadReceiptSettings(): ReceiptSettingsConfig {
  const storeCfg = loadStoreConfig();
  return {
    ...DEFAULT_RECEIPT_SETTINGS,
    cooperativeName: storeCfg.accountHolder
      ? `KOPERASI KARYAWAN PT SAI (${storeCfg.accountHolder})`
      : DEFAULT_RECEIPT_SETTINGS.cooperativeName,
    outletName: storeCfg.counterLocation || DEFAULT_RECEIPT_SETTINGS.outletName,
    phone: storeCfg.piketPhone || DEFAULT_RECEIPT_SETTINGS.phone,
    pickupGuide: storeCfg.counterLocation
      ? `Tunjukkan QR Code ini ke petugas kasir di ${storeCfg.counterLocation}.`
      : DEFAULT_RECEIPT_SETTINGS.pickupGuide,
    paperWidth: '80mm',
  };
}

export function saveReceiptSettings(cfg: ReceiptSettingsConfig) {
  try {
    localStorage.setItem(RECEIPT_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function loadStoreConfig(): StoreOperationalConfig {
  try {
    const raw = localStorage.getItem(CONFIG_KEY);
    if (raw) return { ...DEFAULT_STORE_CONFIG, ...(JSON.parse(raw) as Partial<StoreOperationalConfig>) };
  } catch {
    // ignore storage errors
  }
  return DEFAULT_STORE_CONFIG;
}

export function saveStoreConfig(cfg: StoreOperationalConfig) {
  try {
    localStorage.setItem(CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore storage errors
  }
}

export function loadStoreFaqs(): StoreFaqItem[] {
  try {
    const raw = localStorage.getItem(FAQ_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StoreFaqItem[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore storage errors
  }
  return INITIAL_STORE_FAQS;
}

export function saveStoreFaqs(faqs: StoreFaqItem[]) {
  try {
    localStorage.setItem(FAQ_KEY, JSON.stringify(faqs));
  } catch {
    // ignore storage errors
  }
}
