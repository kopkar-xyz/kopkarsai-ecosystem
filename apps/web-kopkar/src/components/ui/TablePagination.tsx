import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface TablePaginationProps {
  totalItems: number;
  page: number;
  pageSize: number;
  onPageChange: (nextPage: number) => void;
  itemLabel?: string;
}

export const TablePagination: React.FC<TablePaginationProps> = ({
  totalItems,
  page,
  pageSize,
  onPageChange,
  itemLabel = 'data',
}) => {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endIdx = Math.min(totalItems, safePage * pageSize);

  return (
    <div className="px-4 py-3 border-t border-[#F0EBDC] bg-[#FAF8F2]/60 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[12px] text-[#526058]">
      <span className="tabular-nums">
        Menampilkan{' '}
        <strong className="font-medium text-[#18221D]">
          {startIdx}–{endIdx}
        </strong>{' '}
        dari <strong className="font-medium text-[#18221D]">{totalItems}</strong> {itemLabel}
      </span>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          disabled={safePage <= 1}
          onClick={() => onPageChange(safePage - 1)}
          aria-label="Halaman sebelumnya"
          className="h-8 px-2.5 rounded-lg border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] disabled:opacity-45 text-[#18221D] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
        >
          <ChevronLeft className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        <span className="px-2.5 text-[11.5px] font-medium text-[#18221D] tabular-nums">
          Hal {safePage} / {totalPages}
        </span>

        <button
          type="button"
          disabled={safePage >= totalPages}
          onClick={() => onPageChange(safePage + 1)}
          aria-label="Halaman berikutnya"
          className="h-8 px-2.5 rounded-lg border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] disabled:opacity-45 text-[#18221D] inline-flex items-center gap-1 cursor-pointer disabled:cursor-not-allowed"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
