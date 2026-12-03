import React, { useEffect, useState } from 'react';
import { ChevronDown, ChevronUp, Download, History } from 'lucide-react';
import { exportToExcel } from '../../../lib/exportExcel';
import {
  loadAdminChangeLogs,
  type AdminChangeLogEntry,
  type AdminLogScope,
} from '../data/adminChangeLog';

interface PageChangeLogCardProps {
  scope: AdminLogScope;
  title?: string;
  subtitle?: string;
  defaultOpen?: boolean;
}

export const PageChangeLogCard: React.FC<PageChangeLogCardProps> = ({
  scope,
  title = 'Log Perubahan Admin (PIC Audit Trail)',
  subtitle = 'Riwayat seluruh pembaruan dan keputusan operasional yang dilakukan Admin Toko',
  defaultOpen = true,
}) => {
  const [logs, setLogs] = useState<AdminChangeLogEntry[]>(() => loadAdminChangeLogs(scope));
  const [open, setOpen] = useState(defaultOpen);

  useEffect(() => {
    const refresh = () => setLogs(loadAdminChangeLogs(scope));
    refresh();
    window.addEventListener('kopkar-admin-log-updated', refresh);
    return () => window.removeEventListener('kopkar-admin-log-updated', refresh);
  }, [scope]);

  const handleExport = () => {
    exportToExcel(
      `log_perubahan_${scope}`,
      `Log ${scope}`,
      [
        { header: 'Waktu', value: (r) => r.timestamp },
        { header: 'PIC Admin', value: (r) => `${r.actorName} (${r.actorRole})` },
        { header: 'Tindakan', value: (r) => r.action },
        { header: 'Target Data', value: (r) => r.target },
        { header: 'Rincian Perubahan', value: (r) => r.detail },
      ],
      logs
    );
  };

  return (
    <section className="bg-white rounded-2xl border border-[#EAE4D3] overflow-hidden shadow-xs">
      <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3 border-b border-[#F0EBDC]">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-3 text-left cursor-pointer"
        >
          <span className="w-9 h-9 rounded-full bg-[#FAF8F2] border border-[#EAE4D3] text-[#165239] flex items-center justify-center shrink-0">
            <History className="w-4 h-4" />
          </span>
          <div>
            <div className="text-[15px] font-medium text-[#18221D] flex items-center gap-2">
              <span>{title}</span>
              {open ? (
                <ChevronUp className="w-4 h-4 text-[#7A867E]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#7A867E]" />
              )}
            </div>
            <div className="text-[12px] text-[#7A867E] mt-0.5">{subtitle}</div>
          </div>
        </button>

        <div className="flex items-center gap-3 shrink-0">
          <span className="text-[12px] text-[#7A867E] tabular-nums">
            {logs.length} entri tercatat
          </span>
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FAF8F2] hover:bg-[#EAF4EE] border border-[#EAE4D3] text-[12px] font-medium text-[#18221D] cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 text-[#165239]" />
            <span>Export Log Excel</span>
          </button>
        </div>
      </div>

      {open && (
        <div className="max-h-72 overflow-y-auto">
          {logs.length === 0 ? (
            <div className="p-5 text-center text-[12.5px] text-[#7A867E]">
              Belum ada riwayat perubahan admin pada halaman ini.
            </div>
          ) : (
            <>
              {/* Mobile Compact List (< md) */}
              <div className="md:hidden divide-y divide-[#F0EBDC] text-[12px]">
                {logs.map((entry) => (
                  <div key={entry.id} className="px-4 py-3 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-[#165239] truncate">{entry.action}</span>
                      <span className="text-[11px] text-[#7A867E] tabular-nums shrink-0">
                        {entry.timestamp}
                      </span>
                    </div>
                    <div className="text-[#526058] line-clamp-2">
                      <span className="font-medium text-[#18221D]">{entry.target}</span>
                      {entry.detail ? ` — ${entry.detail}` : ''}
                    </div>
                    <div className="text-[11px] text-[#7A867E]">
                      PIC: {entry.actorName} ({entry.actorRole})
                    </div>
                  </div>
                ))}
              </div>

              {/* Desktop Table (>= md) */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left text-[12.5px]">
                  <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11.5px] text-[#7A867E]">
                    <tr>
                      <th className="py-2.5 px-4 sm:px-6 font-medium">Waktu</th>
                      <th className="py-2.5 px-4 font-medium">PIC Admin</th>
                      <th className="py-2.5 px-4 font-medium">Tindakan</th>
                      <th className="py-2.5 px-4 sm:pr-6 font-medium">Rincian Perubahan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EBDC]">
                    {logs.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#FAF8F2]/60 transition-colors">
                        <td className="py-3 px-4 sm:px-6 text-[#7A867E] tabular-nums whitespace-nowrap">
                          {entry.timestamp}
                        </td>
                        <td className="py-3 px-4 font-medium text-[#18221D] whitespace-nowrap">
                          {entry.actorName} ({entry.actorRole})
                        </td>
                        <td className="py-3 px-4 font-medium text-[#165239] whitespace-nowrap">
                          {entry.action}
                        </td>
                        <td className="py-3 px-4 sm:pr-6 text-[#526058]">
                          <span className="font-medium text-[#18221D]">{entry.target}</span>
                          {entry.detail ? ` — ${entry.detail}` : ''}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};
