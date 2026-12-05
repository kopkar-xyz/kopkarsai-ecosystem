import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { FilterCountPill } from '../../../components/ui/FilterCountPill';
import { TablePagination } from '../../../components/ui/TablePagination';
import type { ComplianceRecord } from '../../../types/kopkarAdmin';
import { CATALOG_PRODUCTS } from '../../products/data/catalogProductsData';
import { loadCustomCatalogProducts } from '../../products/data/productStatusStore';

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

const PAGE_SIZE = 5;

export const ComplianceRecordList: React.FC<ComplianceRecordListProps> = ({
  records,
  activeTab,
  selectedId,
  defectCount,
  inactivityCount,
  onTabChange,
  onSelect,
}) => {
  const [search, setSearch] = useState('');
  const [supplierFilter, setSupplierFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const productImageMap = useMemo(() => {
    const all = [...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS];
    const map = new Map<string, string>();
    all.forEach((p) => {
      if (p.image) map.set(p.name.toLowerCase(), p.image);
    });
    return map;
  }, []);

  const supplierOptions = useMemo(
    () => Array.from(new Set(records.map((r) => r.entityName))).sort(),
    [records]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((rec) => {
      if (supplierFilter !== 'ALL' && rec.entityName !== supplierFilter) return false;
      if (!q) return true;
      return `${rec.ticketId ?? ''} ${rec.entityName} ${rec.productName ?? ''} ${rec.issue}`
        .toLowerCase()
        .includes(q);
    });
  }, [records, search, supplierFilter]);

  const paged = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE;
    return filtered.slice(start, start + PAGE_SIZE);
  }, [filtered, page]);

  return (
    <div className="bg-white rounded-2xl border border-[#EAE4D3] overflow-hidden shadow-xs">
      <div className="p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onTabChange('defect');
              setPage(1);
            }}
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
            onClick={() => {
              onTabChange('inactivity');
              setPage(1);
            }}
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

        {/* Filter & Search per Supplier */}
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Cari tiket, produk, atau temuan..."
              className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px]"
            />
          </div>
          <select
            value={supplierFilter}
            onChange={(e) => {
              setSupplierFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px] text-[#18221D]"
          >
            <option value="ALL">Semua Supplier</option>
            {supplierOptions.map((sup) => (
              <option key={sup} value={sup}>
                {sup}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2.5">
          {paged.length === 0 ? (
            <div className="py-8 text-center text-[12.5px] text-[#7A867E]">
              Tidak ada tiket sanksi yang cocok dengan filter.
            </div>
          ) : (
            paged.map((rec) => {
              const isSelected = selectedId === rec.id;
              const imgUrl = rec.productName
                ? productImageMap.get(rec.productName.toLowerCase())
                : undefined;

              return (
                <button
                  key={rec.id}
                  type="button"
                  onClick={() => onSelect(rec)}
                  className={`w-full text-left p-3.5 rounded-xl border transition-all cursor-pointer flex items-start gap-3 ${
                    isSelected
                      ? 'bg-[#FAF7EE] border-[#165239] ring-1 ring-[#165239]/20'
                      : 'bg-white border-[#EAE4D3] hover:bg-[#FAF8F2]'
                  }`}
                >
                  {imgUrl && (
                    <img
                      src={imgUrl}
                      alt={rec.productName || rec.entityName}
                      className="w-11 h-11 rounded-lg object-cover border border-[#EAE4D3] shrink-0"
                    />
                  )}
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-2 py-0.5 rounded-md bg-white border border-[#EAE4D3] text-[10.5px] font-mono font-medium text-[#18221D] shrink-0">
                          {rec.ticketId ?? 'INACT-30D'}
                        </span>
                        <span className="text-[13px] font-medium text-[#18221D] truncate">
                          {rec.productName ?? rec.entityName}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium shrink-0 ${getSeverityBadgeClass(
                          rec.severity
                        )}`}
                      >
                        {rec.severity === 'Suspend' ? 'Blacklist Supplier' : rec.severity}
                      </span>
                    </div>
                    <p className="text-[12px] text-[#526058] line-clamp-1">{rec.issue}</p>
                    <div className="text-[11px] text-[#7A867E]">
                      {rec.entityName} · {rec.date}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      <TablePagination
        totalItems={filtered.length}
        page={page}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
        itemLabel="tiket"
      />
    </div>
  );
};
