export interface KopkarProductReview {
  id: string;
  productId: string;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const STORAGE_KEY = 'kopkar_product_reviews_v1';

const SEED_REVIEWS: KopkarProductReview[] = [
  {
    id: 'rev-seed-1',
    productId: 'prod-01',
    productName: 'Nasi Kotak Ayam Bakar Madu',
    authorName: 'Hendra Setiawan',
    rating: 5,
    comment: 'Porsi pas, ayamnya empuk dan bumbu madunya meresap. Pengiriman tepat waktu untuk rapat.',
    createdAt: '24 Nov 2026',
  },
  {
    id: 'rev-seed-2',
    productId: 'prod-01',
    productName: 'Nasi Kotak Ayam Bakar Madu',
    authorName: 'Dewi Lestari',
    rating: 5,
    comment: 'Kemasan rapi dan masih hangat saat diambil di counter.',
    createdAt: '22 Nov 2026',
  },
  {
    id: 'rev-seed-3',
    productId: 'prod-02',
    productName: 'Snack Box Rapat Tradisional',
    authorName: 'Divisi HRD & Training',
    rating: 5,
    comment: 'Kue nagasari dan lempernya segar, cocok untuk konsumsi pelatihan.',
    createdAt: '23 Nov 2026',
  },
  {
    id: 'rev-seed-4',
    productId: 'prod-04',
    productName: 'Kopi Susu Gula Aren Botol 250ml',
    authorName: 'Agus Pranoto',
    rating: 5,
    comment: 'Rasa kopi seimbang, tidak terlalu manis, praktis dibawa ke area produksi.',
    createdAt: '21 Nov 2026',
  },
];

export function loadKopkarProductReviews(
  productId: string,
  productName?: string
): KopkarProductReview[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const stored: KopkarProductReview[] = raw ? JSON.parse(raw) : [];
    const combined = [...stored, ...SEED_REVIEWS];
    return combined.filter(
      (r) =>
        r.productId === productId ||
        (productName && r.productName.toLowerCase() === productName.toLowerCase())
    );
  } catch {
    return SEED_REVIEWS.filter(
      (r) =>
        r.productId === productId ||
        (productName && r.productName.toLowerCase() === productName.toLowerCase())
    );
  }
}
