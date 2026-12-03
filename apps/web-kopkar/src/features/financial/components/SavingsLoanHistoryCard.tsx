import React, { useState } from 'react';
import { formatCurrencyIDR } from '../../../lib/utils';

export interface SavingsLoanTransaction {
  id: string;
  category: 'SIMPANAN' | 'PINJAMAN';
  type: string;
  description: string;
  date: string;
  amount: number;
  status: 'LUNAS' | 'AKTIF';
}

export interface SavedSimulationItem {
  id: string;
  applicantName: string;
  amount: number;
  tenor: number;
  monthlyInstallment: number;
  dsrPercent: number;
  purpose: string;
  status: 'PENDING_REVIEW' | 'KONSULTASI_AKAD' | 'DITOLAK';
  savedAt: string;
}

const DEFAULT_TRANSACTIONS: SavingsLoanTransaction[] = [
  {
    id: 'tx-01',
    category: 'SIMPANAN',
    type: 'Simpanan Wajib',
    description: 'Potong Gaji Periode November 2026',
    date: '20 Nov 2026',
    amount: 350000,
    status: 'LUNAS',
  },
  {
    id: 'tx-02',
    category: 'PINJAMAN',
    type: 'Angsuran Pinjaman',
    description: 'Cicilan ke-4 dari 6 · Pinjaman Pendidikan',
    date: '05 Nov 2026',
    amount: 1051000,
    status: 'AKTIF',
  },
  {
    id: 'tx-03',
    category: 'SIMPANAN',
    type: 'Simpanan Sukarela',
    description: 'Setoran Mandiri Via Transfer',
    date: '20 Okt 2026',
    amount: 1000000,
    status: 'LUNAS',
  },
  {
    id: 'tx-04',
    category: 'PINJAMAN',
    type: 'Pinjaman Tunai',
    description: 'Pinjaman Pendidikan Karyawan',
    date: '15 Jul 2026',
    amount: 6000000,
    status: 'AKTIF',
  },
];

interface SavingsLoanHistoryCardProps {
  items?: SavingsLoanTransaction[];
  savedSimulations?: SavedSimulationItem[];
}

export const SavingsLoanHistoryCard: React.FC<SavingsLoanHistoryCardProps> = ({
  items = DEFAULT_TRANSACTIONS,
  savedSimulations = [],
}) => {
  const [filter, setFilter] = useState<'ALL' | 'SIMPANAN' | 'PINJAMAN' | 'SIMULASI'>('ALL');

  const visibleTx = items.filter((tx) => {
    if (filter === 'SIMPANAN') return tx.category === 'SIMPANAN';
    if (filter === 'PINJAMAN') return tx.category === 'PINJAMAN';
    return true;
  });

  return (
    <div className="h-full bg-white border border-[#EAE4D3] rounded-2xl p-5 sm:p-6 flex flex-col gap-4 select-none shadow-2xs">
      {/* Header Riwayat & Filter */}
      <div className="flex flex-col gap-3 pb-3 border-b border-[#F0EBDC]">
        <div>
          <h2 className="text-[16px] font-medium text-[#18221D]">
            Riwayat Simpanan &amp; Pinjaman
          </h2>
          <p className="text-[11.5px] text-[#7A867E] mt-0.5">
            Mutasi rekening koperasi &amp; daftar simulasi tersimpan
          </p>
        </div>

        <div className="inline-flex flex-wrap gap-1 bg-[#FAF8F2] p-1 rounded-xl border border-[#EAE4D3] self-start">
          {[
            { id: 'ALL' as const, label: 'Semua' },
            { id: 'SIMPANAN' as const, label: 'Simpanan' },
            { id: 'PINJAMAN' as const, label: 'Pinjaman' },
            { id: 'SIMULASI' as const, label: `Simulasi (${savedSimulations.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer transition-colors ${
                filter === tab.id
                  ? 'bg-[#165239] text-white'
                  : 'text-[#526058] hover:text-[#18221D]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {filter === 'SIMULASI' ? (
        <div className="flex-1 space-y-2.5">
          {savedSimulations.length === 0 ? (
            <div className="py-10 px-4 text-center rounded-xl bg-[#FAF8F2] border border-dashed border-[#EAE4D3] text-[12px] text-[#7A867E]">
              Belum ada hasil simulasi yang disimpan. Atur nominal dan klik <strong>Simpan Hasil Simulasi</strong> di kalkulator sebelah kiri.
            </div>
          ) : (
            savedSimulations.map((sim) => {
              return (
                <div
                  key={sim.id}
                  className="p-3.5 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] flex items-start justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[12.5px] font-medium text-[#18221D]">
                        {formatCurrencyIDR(sim.amount)} · {sim.tenor} Bulan
                      </span>
                      <span className="px-2 py-0.5 rounded-md text-[10px] font-medium bg-[#EAF4EE] text-[#15803D]">
                        Simulasi
                      </span>
                    </div>
                    <div className="text-[11px] text-[#526058] mt-0.5">{sim.purpose}</div>
                    <div className="text-[10.5px] text-[#7A867E] mt-1">
                      Disimpan {sim.savedAt} · Estimasi THP ~{sim.dsrPercent}%
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10.5px] text-[#7A867E]">Cicilan/bln</div>
                    <div className="text-[13px] font-medium text-[#165239] tabular-nums">
                      {formatCurrencyIDR(sim.monthlyInstallment)}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="flex-1 flex flex-col">
          {/* Baris Kolom Header */}
          <div className="bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl px-3.5 py-2 flex items-center justify-between text-[11px] font-medium text-[#526058]">
            <span>Jenis &amp; Keterangan</span>
            <div className="flex items-center gap-5">
              <span>Nominal</span>
              <span className="w-14 text-right">Status</span>
            </div>
          </div>

          {/* List Item Transaksi */}
          <div className="divide-y divide-[#F0EBDC] mt-1">
            {visibleTx.map((tx) => (
              <div key={tx.id} className="py-3 flex items-start justify-between gap-3 text-[12.5px]">
                <div className="min-w-0">
                  <span className="font-medium text-[#18221D] block">
                    {tx.type}
                  </span>
                  <span className="text-[11px] text-[#7A867E] block mt-0.5 leading-relaxed">
                    {tx.description} · {tx.date}
                  </span>
                </div>

                <div className="flex items-center gap-4 shrink-0 pt-0.5">
                  <span className="font-medium text-[#18221D] tabular-nums">
                    {formatCurrencyIDR(tx.amount)}
                  </span>
                  <span
                    className={`text-[11px] font-medium px-2 py-0.5 rounded-md w-14 text-center ${
                      tx.status === 'LUNAS'
                        ? 'bg-[#EAF4EE] text-[#15803D]'
                        : 'bg-[#EFF6FF] text-[#1D4ED8]'
                    }`}
                  >
                    {tx.status === 'LUNAS' ? 'Lunas' : 'Aktif'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
