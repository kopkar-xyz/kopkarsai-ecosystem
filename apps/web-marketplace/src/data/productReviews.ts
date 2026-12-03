export interface ProductReviewItem {
  id: string;
  productId: string;
  productName: string;
  authorName: string;
  rating: number;
  comment: string;
  createdAt: string;
}

const STORAGE_KEY = 'kopkar_product_reviews_v1';

const DEFAULT_REVIEWS: ProductReviewItem[] = [
  {
    id: 'rev-1',
    productId: 'nagasari',
    productName: 'Nagasari',
    authorName: 'Budi Santoso',
    rating: 5,
    comment: 'Manisnya pas, masih hangat waktu diambil di counter jam istirahat.',
    createdAt: '22 Nov 2026',
  },
  {
    id: 'rev-2',
    productId: 'krupuk-ikan',
    productName: 'Krupuk Ikan',
    authorName: 'Siti Rahma',
    rating: 5,
    comment: 'Renyah banget dan nggak bau amis, cocok buat teman makan siang.',
    createdAt: '21 Nov 2026',
  },
];

export function loadProductReviews(productId: string, productName?: string): ProductReviewItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const stored: ProductReviewItem[] = raw ? JSON.parse(raw) : [];
    const combined = [...stored, ...DEFAULT_REVIEWS];
    return combined.filter(
      (r) =>
        r.productId === productId ||
        (productName && r.productName.toLowerCase() === productName.toLowerCase())
    );
  } catch {
    return DEFAULT_REVIEWS.filter((r) => r.productId === productId);
  }
}

export function saveProductReview(review: ProductReviewItem): void {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const stored: ProductReviewItem[] = raw ? JSON.parse(raw) : [];
    localStorage.setItem(STORAGE_KEY, JSON.stringify([review, ...stored]));
  } catch {
    // Ignore storage error
  }
}
