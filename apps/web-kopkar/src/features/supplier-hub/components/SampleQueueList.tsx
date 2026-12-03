import React from 'react';
import { Download, FlaskConical } from 'lucide-react';
import type { SampleTest } from '../../../types/kopkarSupplier';

export type SampleQueueFilter = 'Semua' | 'Uji' | 'Lulus' | 'Perlu Revisi';

interface SampleQueueListProps {
  samples: SampleTest[];
  selectedId: string;
  filter: SampleQueueFilter;
  onFilterChange: (filter: SampleQueueFilter) => void;
  onExportExcel: () => void;
  onSelect: (sample: SampleTest) => void;
}

const FILTER_OPTIONS: SampleQueueFilter[] = ['Semua', 'Uji', 'Lulus', 'Perlu Revisi'];

export const SampleQueueList: React.FC<SampleQueueListProps> = ({
  samples,
  selectedId,
  filter,
  onFilterChange,
  onExportExcel,
  onSelect,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-3.5 shadow-2xs">
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 className="text-[16px] sm:text-[17.5px] font-medium text-[#18221D]">Antrean Uji Sampel</h2>
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="inline-flex items-center rounded-xl bg-[#FAF7EE] border border-[#EAE4D3] p-0.5">
            {FILTER_OPTIONS.map((key) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onFilterChange(key)}
                  className={`px-2.5 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-[#165239] text-white shadow-2xs'
                      : 'text-[#5C6F67] hover:text-[#18221D]'
                  }`}
                >
                  {key}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#EAF4EE] text-[11.5px] font-medium text-[#18221D] cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#165239]" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {samples.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#EAE4D3] bg-[#FAF7EE]/60 p-6 text-center text-[12.5px] text-[#7A867E]">
            Belum ada sampel pada kategori ini.
          </div>
        ) : (
          samples.map((s) => {
            const isSelected = selectedId === s.id;
            const hasChecklistIssue = Object.values(s.checklist).some((ok) => !ok);

            let badgeLabel = 'Dijadwalkan';
            let badgeClass = 'bg-[#FEF3C7]/70 text-[#B45309]';
            if (s.status === 'OK') {
              badgeLabel = 'Lulus · OK';
              badgeClass = 'bg-[#EAF4EE] text-[#15803D]';
            } else if (s.status === 'N-OK') {
              badgeLabel = 'Perlu Revisi · N-OK';
              badgeClass = 'bg-[#FEF2F2] text-[#B91C1C]';
            } else if (s.stageBadge === 'IN_TESTING' || s.stageBadge === 'UNDER_REVIEW') {
              badgeLabel = hasChecklistIssue ? 'Sedang Diuji · N-OK' : 'Sedang Diuji';
              badgeClass = 'bg-[#FEF3C7] text-[#B45309]';
            }

            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onSelect(s)}
                className={`w-full text-left p-3.5 rounded-xl border transition-colors cursor-pointer space-y-2.5 ${
                  isSelected
                    ? 'bg-[#FAF7EE] border-[#165239]/60'
                    : 'bg-white border-[#EAE4D3] hover:bg-[#FAF7EE]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    {s.image ? (
                      <img
                        src={s.image}
                        alt={s.productName}
                        className="w-12 h-12 rounded-xl object-cover shrink-0 border border-[#EAE4D3]"
                      />
                    ) : (
                      <div className="w-12 h-12 rounded-xl bg-[#EAF4EE] text-[#1F5B45] flex items-center justify-center shrink-0">
                        <FlaskConical className="w-5 h-5" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="font-medium text-[13.5px] text-[#18221D] truncate">
                        {s.productName}
                      </div>
                      <div className="text-[11.5px] font-normal text-[#7A867E] truncate">
                        {s.supplier} · {s.batchCode}
                      </div>
                    </div>
                  </div>

                  <span
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-medium shrink-0 tabular-nums ${badgeClass}`}
                  >
                    {badgeLabel}
                  </span>
                </div>

                {/* 3-Date Mini Strip (disembunyikan di mobile karena sudah ada di panel detail) */}
                <div className="hidden sm:grid sm:grid-cols-3 gap-2 pt-2 border-t border-[#F0EBDC] text-[11px] tabular-nums font-sans">
                  <div>
                    <span className="text-[#7A867E]">Drop: </span>
                    <span className="font-medium text-[#18221D]">
                      {s.dropDateLabel ?? s.submittedDate}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#7A867E]">Uji: </span>
                    <span className="font-medium text-[#18221D]">
                      {s.testDateLabel ?? 'Kamis, 26 Nov'}
                    </span>
                  </div>
                  <div className="sm:text-right">
                    <span className="text-[#7A867E]">Hasil: </span>
                    <span className="font-medium text-[#18221D]">
                      {s.announcementDateLabel ?? 'Jumat, 27 Nov'}
                    </span>
                  </div>
                </div>

                {s.inspectorNote && (
                  <div className="hidden sm:block px-2.5 py-1.5 rounded-lg bg-[#EAF4EE]/70 text-[11.5px] text-[#1F5B45] truncate font-sans">
                    <span className="font-medium">Catatan Tim Kurasi:</span> {s.inspectorNote}
                  </div>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};
