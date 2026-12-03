import React from 'react';
import { MessageSquare, Star } from 'lucide-react';
import type { KopkarProductReview } from '../data/productReviewsReader';

interface ProductDetailReviewsCardProps {
  reviews: KopkarProductReview[];
  fallbackRating: number;
}

export const ProductDetailReviewsCard: React.FC<ProductDetailReviewsCardProps> = ({
  reviews,
  fallbackRating,
}) => {
  const avgRating =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : fallbackRating.toFixed(1);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Star className="w-5 h-5 fill-[#B45309]" />
          </div>
          <div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-[22px] font-normal text-[#18221D] tabular-nums">{avgRating}</span>
              <span className="text-[12px] text-[#7A867E]">/ 5.0</span>
            </div>
            <div className="text-[11.5px] text-[#7A867E]">
              Berdasarkan {reviews.length} ulasan pembeli di Marketplace
            </div>
          </div>
        </div>
        <span className="text-[11.5px] text-[#526058]">
          Ulasan otomatis masuk setelah pembeli menyelesaikan pesanan di Marketplace.
        </span>
      </div>

      {reviews.length === 0 ? (
        <div className="p-8 rounded-xl border border-[#EAE4D3] bg-white text-center text-[12.5px] text-[#7A867E] space-y-1.5">
          <MessageSquare className="w-5 h-5 mx-auto text-[#7A867E]/70" />
          <div>Belum ada ulasan tertulis untuk produk ini.</div>
        </div>
      ) : (
        <div className="space-y-2.5">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="p-4 rounded-xl border border-[#EAE4D3] bg-white space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-medium text-[#18221D]">{rev.authorName}</span>
                  <span className="text-[11px] text-[#7A867E]">· {rev.createdAt}</span>
                </div>
                <span className="inline-flex items-center gap-0.5 text-[12px] font-medium text-[#B45309] tabular-nums">
                  <Star className="w-3.5 h-3.5 fill-[#F2C94C] text-[#F2C94C]" />
                  {rev.rating}.0
                </span>
              </div>
              <p className="text-[12.5px] text-[#526058] leading-relaxed">{rev.comment}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
