import React from 'react';
import { FilterCountPill } from '../../../components/ui/FilterCountPill';
import type { ComplianceRecord } from '../../../types/kopkarAdmin';

interface ComplianceRecordListProps {
  records: ComplianceRecord[];
  activeTab: 'defect' | 'inactivity';
  selectedId: string;
  defectCount: number;
  inactivityCount: number;
  onTabChange: (tab: 'defect' | 'inactivity') => void;
  onSelect: (record: ComplianceRecord) => void;
}

const getSeverityBadgeClass = (severity: ComplianceRecord['severity']) => {
  switch (severity) {
    case 'Normal':
      return 'bg-[#EAF4EE] text-[#165239]';
    case 'Teguran 1':
      return 'bg-[#FEF3C7] text-[#B45309]';
    case 'Teguran 2':
      return 'bg-[#FEE2E2] text-[#B91C1C]';
    default:
      return 'bg-[#FEE2E2] text-[#991B1B]';
  }
};

export const ComplianceRecordList: React.FC<ComplianceRecordListProps> = ({
  records,
  activeTab,
  selectedId,
  defectCount,
  inactivityCount,
  onTabChange,
  onSelect,
}) => {
  return (
    <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-4 shadow-xs">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onTabChange('defect')}
          className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer transition-colors inline-flex items-center ${
            activeTab === 'defect'
              ? 'bg-[#165239] text-white shadow-2xs'
              : 'bg-[#FAF7EE] text-[#526058] hover:text-[#18221D]'
          }`}
        >
          <span>Tiket Cacat Mutu</span>
          <FilterCountPill count={defectCount} active={activeTab === 'defect'} />
        </button>
        <button
          type="button"
          onClick={() => onTabChange('inactivity')}
          className={`px-3.5 py-1.5 rounded-full text-[12px] font-medium cursor-pointer transition-colors inline-flex items-center ${
            activeTab === 'inactivity'
              ? 'bg-[#165239] text-white shadow-2xs'
              : 'bg-[#FAF7EE] text-[#526058] hover:text-[#18221D]'
          }`}
        >
          <span>Timer Inaktivitas 30 Hari</span>
          <FilterCountPill count={inactivityCount} active={activeTab === 'inactivity'} />
        </button>
      </div>

      <div className="space-y-2.5">
        {records.map((rec) => {
          const isSelected = selectedId === rec.id;

          return (
            <button
              key={rec.id}
              type="button"
              onClick={() => onSelect(rec)}
              className={`w-full text-left p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                isSelected
                  ? 'bg-[#FAF7EE] border-[#165239] ring-1 ring-[#165239]/20'
                  : 'bg-white border-[#EAE4D3] hover:bg-[#FAF8F2]'
              }`}
            >
              {/* Row 1: Kode Tiket + Nama Produk & Badge Sanksi */}
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="px-2 py-0.5 rounded-md bg-white border border-[#EAE4D3] text-[11px] font-mono font-medium text-[#18221D] shrink-0">
                    {rec.ticketId ?? 'INACT-30D'}
                  </span>
                  <span className="text-[13.5px] font-medium text-[#18221D] truncate">
                    {rec.productName ?? rec.entityName}
                  </span>
                </div>

                <span
                  className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium shrink-0 ${getSeverityBadgeClass(
                    rec.severity
                  )}`}
                >
                  {rec.severity === 'Skorsing 7-30 Hari' ? 'Skorsing 1 Bln' : rec.severity}
                </span>
              </div>

              {/* Row 2: Mitra + Unit & Tanggal / Inaktivitas */}
              <div className="flex items-center justify-between gap-2 text-[11.5px]">
                <span className="text-[#7A867E] truncate">
                  {rec.entityName} · {rec.departmentOrUnit}
                </span>
                {typeof rec.inactiveDays === 'number' ? (
                  <span className="font-medium text-[#B45309] tabular-nums shrink-0">
                    {rec.inactiveDays} hari inaktif
                  </span>
                ) : (
                  <span className="font-normal text-[#7A867E] tabular-nums shrink-0">
                    {rec.date}
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
