import React from 'react';
import { Check, Eye, X } from 'lucide-react';
import { formatCurrencyIDR } from '../../../lib/utils';
import type { SampleTest } from '../../../types/kopkarSupplier';

export type ChecklistKey = keyof SampleTest['checklist'];

const CHECKLIST_ITEMS: Array<{ key: ChecklistKey; label: string }> = [
  { key: 'rasa', label: 'Rasa & Aroma' },
  { key: 'kemasan', label: 'Kebersihan Kemasan' },
  { key: 'suhu', label: 'Ketahanan Suhu' },
  { key: 'porsi', label: 'Akurasi Porsi' },
];

interface SampleInspectionCardProps {
  sample: SampleTest;
  noteInput: string;
  isReadOnly?: boolean;
  onNoteChange: (note: string) => void;
  onChecklistChange: (key: ChecklistKey, value: boolean) => void;
  onEvaluate: (decision: 'OK' | 'N-OK') => void;
}

export const SampleInspectionCard: React.FC<SampleInspectionCardProps> = ({
  sample,
  noteInput,
  isReadOnly = false,
  onNoteChange,
  onChecklistChange,
  onEvaluate,
}) => {
  const sellingPrice = sample.sellingPrice ?? 15000;
  const marginPct = sample.financialMarginPct ?? 20;
  const costPrice = sample.costPrice ?? Math.round(sellingPrice * (1 - marginPct / 100));
  const hasChecklistIssue = Object.values(sample.checklist).some((ok) => !ok);

  const resultLabel =
    sample.status === 'OK'
      ? 'OK'
      : sample.status === 'N-OK' || hasChecklistIssue
      ? 'N-OK'
      : 'Menunggu';

  const resultBadgeClass =
    resultLabel === 'OK'
      ? 'bg-[#EAF4EE] text-[#15803D] border-[#B7DFC7]'
      : resultLabel === 'N-OK'
      ? 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]'
      : 'bg-[#FEF3C7] text-[#B45309] border-[#FDE68A]';

  return (
    <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-6 space-y-4 shadow-2xs">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 pb-3.5 border-b border-[#F0EBDC]">
        <div>
          <h2 className="text-[16px] sm:text-[17.5px] font-medium text-[#18221D]">{sample.productName}</h2>
          <p className="text-[12px] font-normal text-[#7A867E] mt-0.5 font-sans">
            {sample.supplier} · {sample.category} · {sample.batchCode}
          </p>
        </div>
        <div className="text-right shrink-0">
          <div className="text-[10.5px] text-[#7A867E] font-sans mb-1">Hasil Uji Sampel</div>
          <span
            className={`inline-flex items-center px-3 py-0.5 rounded-lg border text-[12px] font-medium tabular-nums ${resultBadgeClass}`}
          >
            {resultLabel}
          </span>
        </div>
      </div>

      {/* 3-Date Timeline */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 p-3.5 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3] tabular-nums font-sans">
        <div>
          <div className="text-[11px] text-[#7A867E]">Drop Fisik</div>
          <div className="text-[12.5px] font-medium text-[#18221D] mt-0.5">
            {sample.dropDateLabel ?? sample.submittedDate}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#7A867E]">Uji Rasa</div>
          <div className="text-[12.5px] font-medium text-[#18221D] mt-0.5">
            {sample.testDateLabel ?? 'Kamis, 26 Nov'}
          </div>
        </div>
        <div>
          <div className="text-[11px] text-[#7A867E]">Pengumuman</div>
          <div className="text-[12.5px] font-medium text-[#18221D] mt-0.5">
            {sample.announcementDateLabel ?? 'Jumat, 27 Nov'}
          </div>
        </div>
      </div>

      {/* 4 Organoleptic Checklists (2x2) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {CHECKLIST_ITEMS.map(({ key, label }) => {
          const isOk = sample.checklist[key];
          return (
            <div
              key={key}
              className="flex items-center justify-between gap-2 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3] px-3.5 py-2.5"
            >
              <span className="text-[12.5px] font-medium text-[#18221D] font-sans">{label}</span>
              {isReadOnly ? (
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md border text-[11px] font-medium shrink-0 ${
                    isOk
                      ? 'bg-[#EAF4EE] text-[#15803D] border-[#B7DFC7]'
                      : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FCA5A5]'
                  }`}
                >
                  {isOk ? <Check className="w-3 h-3" /> : <X className="w-3 h-3" />}
                  <span>{isOk ? 'OK' : 'N-OK'}</span>
                </span>
              ) : (
                <div className="inline-flex items-center rounded-lg bg-white border border-[#EAE4D3] p-0.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onChecklistChange(key, true)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                      isOk
                        ? 'bg-[#15803D] text-white'
                        : 'text-[#7A867E] hover:text-[#18221D]'
                    }`}
                  >
                    OK
                  </button>
                  <button
                    type="button"
                    onClick={() => onChecklistChange(key, false)}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-medium cursor-pointer transition-colors ${
                      !isOk
                        ? 'bg-[#B91C1C] text-white'
                        : 'text-[#7A867E] hover:text-[#18221D]'
                    }`}
                  >
                    N-OK
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Evaluasi Struktur Harga (KK-BR-003) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3] px-3.5 py-2.5 text-[12.5px] font-sans">
        <span className="text-[#526058]">Usulan Harga (HPP → Harga Jual Koperasi)</span>
        <span className="font-medium tabular-nums text-[#165239]">
          {formatCurrencyIDR(costPrice)} → {formatCurrencyIDR(sellingPrice)} (Margin {marginPct}%)
        </span>
      </div>

      {isReadOnly ? (
        <div className="rounded-xl bg-[#FAF7EE] border border-[#EAE4D3] p-4 space-y-1.5 text-[12.5px]">
          <div className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-[0.06em] text-[#165239]">
            <Eye className="w-3.5 h-3.5" />
            <span>Catatan Tim Kurasi (Hasil Uji)</span>
          </div>
          <p className="text-[#526058] leading-relaxed">
            {noteInput || sample.inspectorNote || 'Belum ada catatan evaluasi dari tim kurasi toko.'}
          </p>
        </div>
      ) : (
        <>
          <div>
            <label
              htmlFor="inspector-note"
              className="block text-[12.5px] font-medium text-[#5C6F67] mb-1.5 font-sans"
            >
              Catatan Tim Kurasi
            </label>
            <textarea
              id="inspector-note"
              rows={3}
              value={noteInput}
              onChange={(e) => onNoteChange(e.target.value)}
              placeholder="Catatan singkat kualitas sampel atau instruksi revisi..."
              className="w-full bg-[#FAF7EE] border border-[#EAE4D3] rounded-xl p-3 text-[13px] font-sans focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#165239]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => onEvaluate('N-OK')}
              className="px-4 py-2 rounded-xl border border-[#FCA5A5] text-[#B91C1C] hover:bg-[#FEF2F2] text-[12.5px] font-medium cursor-pointer transition-colors"
            >
              Minta Revisi (N-OK)
            </button>
            <button
              type="button"
              onClick={() => onEvaluate('OK')}
              className="px-4 py-2 rounded-xl bg-[#165239] hover:bg-[#12422E] text-white text-[12.5px] font-medium cursor-pointer transition-colors"
            >
              Luluskan Sampel (OK)
            </button>
          </div>
        </>
      )}
    </div>
  );
};
