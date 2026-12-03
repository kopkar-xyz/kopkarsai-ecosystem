import React from 'react';
import { Download, Plus } from 'lucide-react';

interface ComplianceKpiCardsProps {
  normalCount: number;
  defectActiveCount: number;
  inactivityCount: number;
  showForm: boolean;
  isReadOnly?: boolean;
  onToggleForm: () => void;
  onExportExcel: () => void;
}

export const ComplianceKpiCards: React.FC<ComplianceKpiCardsProps> = ({
  normalCount,
  defectActiveCount,
  inactivityCount,
  showForm,
  isReadOnly = false,
  onToggleForm,
  onExportExcel,
}) => {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 select-none">
      {/* 1. Status Kepatuhan Normal */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-[#EAE4D3] flex flex-col justify-between shadow-2xs">
        <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Suplai Patuh / Normal</div>
        <div className="mt-1 text-[20px] sm:text-[26px] font-normal text-[#165239] tabular-nums leading-tight">
          {normalCount} produk
        </div>
        <div className="hidden sm:block mt-1 text-[11.5px] font-normal text-[#15803D]">
          Aktif tanpa pelanggaran mutu
        </div>
      </div>

      {/* 2. Tiket Barang Rusak & Mutu */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-[#EAE4D3] flex flex-col justify-between shadow-2xs">
        <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Barang Rusak &amp; Mutu</div>
        <div className="mt-1 text-[20px] sm:text-[26px] font-normal text-[#B45309] tabular-nums leading-tight">
          {defectActiveCount} aktif
        </div>
        <div className="hidden sm:block mt-1 text-[11.5px] font-normal text-[#7A867E]">
          Tanggungan finansial supplier
        </div>
      </div>

      {/* 3. Inaktivitas 1 Bulan */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-[#EAE4D3] flex flex-col justify-between shadow-2xs">
        <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Inaktivitas 1 Bulan</div>
        <div className="mt-1 text-[20px] sm:text-[26px] font-normal text-[#18221D] tabular-nums leading-tight">
          {inactivityCount} produk
        </div>
        <div className="hidden sm:block mt-1 text-[11.5px] font-normal text-[#7A867E]">
          Nonaktif otomatis setelah 30 hari
        </div>
      </div>

      {/* 4. Laporan & Temuan */}
      <div className="p-3.5 sm:p-5 rounded-2xl bg-white border border-[#EAE4D3] flex flex-col justify-between gap-2.5 shadow-2xs">
        <div>
          <div className="text-[12px] font-medium text-[#18221D]">Laporan &amp; Temuan</div>
          <div className="text-[11px] font-normal text-[#7A867E] mt-0.5">
            {isReadOnly ? 'Rekap kepatuhan & export Excel' : 'Tiket cacat & rekap Excel'}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#EAF4EE] text-[12px] font-medium text-[#18221D] cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#165239]" />
            <span>Export Excel</span>
          </button>
          {!isReadOnly && (
            <button
              type="button"
              onClick={onToggleForm}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#165239] hover:bg-[#12422E] text-white text-[12px] font-medium cursor-pointer transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{showForm ? 'Tutup' : 'Catat'}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
