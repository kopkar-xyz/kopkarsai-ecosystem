import React, { useState } from 'react';
import { CheckCircle2, Star, X } from 'lucide-react';
import { Order } from '../../../types/order';
import { saveProductReview } from '../../../data/productReviews';

interface ProductReviewModalProps {
  order: Order | null;
  onClose: () => void;
}

export const ProductReviewModal: React.FC<ProductReviewModalProps> = ({ order, onClose }) => {
  const [itemId, setItemId] = useState(order?.items[0]?.id ?? '');
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!order) return null;

  const selectedItem = order.items.find((i) => i.id === itemId) ?? order.items[0];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    saveProductReview({
      id: `rev-${Date.now()}`,
      productId: selectedItem.id,
      productName: selectedItem.name,
      authorName: order.customerName,
      rating,
      comment: comment.trim() || 'Produk sesuai pesanan dan memuaskan.',
      createdAt: 'Hari Ini',
    });
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4 shadow-2xl text-xs"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#EAE3D5]">
          <h3 className="font-heading text-base font-bold text-[#1A1615]">Beri Ulasan Produk</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#FAF6F0] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-4 py-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#E5F3EB] text-[#2E6B4F] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="font-bold text-sm text-[#1A1615]">Terima Kasih atas Ulasan Anda!</p>
              <p className="text-[11.5px] text-[#665E60] mt-1">
                Ulasan untuk <strong>{selectedItem?.name}</strong> sudah tampil di halaman detail produk.
              </p>
            </div>
            <button type="button" onClick={onClose} className="w-full py-2.5 rounded-xl bg-[#83273B] text-white font-semibold cursor-pointer">
              Selesai
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-semibold text-[#665E60] mb-1">Pilih Produk</label>
              <select value={itemId} onChange={(e) => setItemId(e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF6F0] border border-[#EAE3D5]">
                {order.items.map((it) => (
                  <option key={it.id} value={it.id}>{it.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#665E60] mb-1.5">Penilaian Bintang</label>
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    className="p-1 cursor-pointer transition-transform active:scale-95"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        star <= rating ? 'fill-[#E5A812] text-[#E5A812]' : 'text-[#D6CEC2]'
                      }`}
                    />
                  </button>
                ))}
                <span className="ml-2 font-semibold text-[#1A1615]">{rating} / 5</span>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#665E60] mb-1">Ulasan Anda</label>
              <textarea
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Bagaimana rasa, porsi, atau kemasannya?"
                className="w-full p-3 rounded-xl bg-[#FAF6F0] border border-[#EAE3D5]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#EAE3D5]">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D5] cursor-pointer">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#83273B] text-white font-semibold cursor-pointer">
                Kirim Ulasan
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
