import React from 'react';
import { Calendar, FlaskConical, CheckCircle2, ArrowRight } from 'lucide-react';

export const SampleCycleHeader: React.FC = () => {
  return (
    <div className="pt-2.5 border-t border-[#F0EBDC] flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2 text-[12px] font-sans">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF7EE] border border-[#EAE4D3] font-medium text-[#18221D]">
          <Calendar className="w-3.5 h-3.5 text-[#526058]" />
          <span>1. Drop Sel/Rab</span>
        </span>
        <ArrowRight className="w-3.5 h-3.5 text-[#B6B09F]" />
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FEF3C7]/65 border border-[#FDE68A] font-medium text-[#B45309]">
          <FlaskConical className="w-3.5 h-3.5 text-[#B45309]" />
          <span>2. Uji Organoleptik Kamis</span>
        </span>
        <ArrowRight className="w-3.5 h-3.5 text-[#B6B09F]" />
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#EAF4EE] border border-[#B7DFC7] font-medium text-[#165239]">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#165239]" />
          <span>3. Pengumuman Hasil Jumat</span>
        </span>
      </div>
      <span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-[#FAF8F2] border border-[#EAE4D3] text-[11px] font-medium text-[#526058] font-sans">
        Jadwal kurasi mingguan · Shift A/B (SAI-B/T)
      </span>
    </div>
  );
};
