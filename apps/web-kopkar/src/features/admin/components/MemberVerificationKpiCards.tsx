import React from 'react';
import { Award, ShieldCheck, UserCheck } from 'lucide-react';

interface MemberVerificationKpiCardsProps {
  pendingCount: number;
  headWaitCount: number;
  activeCount: number;
}

export const MemberVerificationKpiCards: React.FC<MemberVerificationKpiCardsProps> = ({
  pendingCount,
  headWaitCount,
  activeCount,
}) => {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-4">
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
        <div className="min-w-0">
          <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Tahap 1 · Cek Berkas</div>
          <div className="text-[20px] sm:text-[26px] font-normal text-[#B45309] tabular-nums leading-tight mt-1">
            {pendingCount}
          </div>
          <div className="hidden sm:block text-[11.5px] font-normal text-[#7A867E] mt-1">Validasi NIK &amp; KTP</div>
        </div>
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#FEF3C7]/75 text-[#B45309] flex items-center justify-center shrink-0">
          <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
        <div className="min-w-0">
          <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Tahap 2 · Approval Kepala</div>
          <div className="text-[20px] sm:text-[26px] font-normal text-[#1D4ED8] tabular-nums leading-tight mt-1">
            {headWaitCount}
          </div>
          <div className="hidden sm:block text-[11.5px] font-normal text-[#7A867E] mt-1">Menunggu persetujuan final</div>
        </div>
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
          <Award className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
      </div>

      <div className="col-span-2 sm:col-span-1 bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
        <div className="min-w-0">
          <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Anggota Resmi Aktif</div>
          <div className="text-[20px] sm:text-[26px] font-normal text-[#165239] tabular-nums leading-tight mt-1">
            {140 + activeCount}
          </div>
          <div className="hidden sm:block text-[11.5px] font-normal text-[#15803D] mt-1">
            Akun aktif &amp; akses SSO
          </div>
        </div>
        <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
          <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
        </div>
      </div>
    </div>
  );
};
