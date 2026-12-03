import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import { FinancialMetricsHeader } from '../features/financial/components/FinancialMetricsHeader';
import { LoanCalculatorCard } from '../features/financial/components/LoanCalculatorCard';
import {
  SavingsLoanHistoryCard,
  type SavedSimulationItem,
} from '../features/financial/components/SavingsLoanHistoryCard';
import { SavingsShuCard } from '../features/financial/components/SavingsShuCard';

const MAX_LOAN_CEILING = 50000000;
const STORAGE_KEY_APPS = 'kopkar_sinjam_applications_v1';

function loadSimulations(): SavedSimulationItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_APPS);
    return raw ? (JSON.parse(raw) as SavedSimulationItem[]) : [];
  } catch {
    return [];
  }
}

function saveSimulations(list: SavedSimulationItem[]) {
  try {
    localStorage.setItem(STORAGE_KEY_APPS, JSON.stringify(list));
  } catch {
    // ignore storage errors
  }
}

/**
 * FinancialView (Layanan Sinjam / Kalkulator Simulasi Simpan Pinjam) — KK-SCR-012
 * Khusus simulasi angsuran & transparansi saldo (tanpa alur approval).
 */
export const FinancialView: React.FC = () => {
  const [currentDebt] = useState(15000000);
  const [savedSimulations, setSavedSimulations] = useState<SavedSimulationItem[]>(loadSimulations);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const remainingCeiling = Math.max(0, MAX_LOAN_CEILING - currentDebt);
  const isLimitReached = remainingCeiling <= 0;

  const notify = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const handleSubmitLoan = (
    amount: number,
    tenor: number,
    purpose: string,
    dsrPercent: number
  ) => {
    if (isLimitReached || amount > remainingCeiling) return;
    const monthlyInstallment = Math.round(amount / tenor) + Math.round(amount * 0.01);
    const nextItem: SavedSimulationItem = {
      id: `SIM-${Date.now().toString().slice(-6)}`,
      applicantName: 'Simulasi Anggota',
      amount,
      tenor,
      monthlyInstallment,
      dsrPercent,
      purpose: purpose.trim() || 'Simulasi Pinjaman Anggota',
      status: 'PENDING_REVIEW',
      savedAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
    };
    const nextList = [nextItem, ...savedSimulations];
    setSavedSimulations(nextList);
    saveSimulations(nextList);
    notify(
      `Hasil simulasi Rp ${amount.toLocaleString('id-ID')} (${tenor} bulan) disimpan ke daftar Simulasi.`
    );
  };

  return (
    <div className="space-y-4 sm:space-y-5 animate-fadeIn select-none">
      {toastMsg && (
        <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#B7DFC7] text-[12px] font-medium text-[#165239] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {isLimitReached && (
        <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[12px] text-[#991B1B] flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#DC2626]" />
          <div>
            <strong className="font-medium">Plafon Maksimal Rp 50.000.000 Telah Tercapai.</strong>{' '}
            Harap selesaikan angsuran berjalan sebelum melakukan simulasi pinjaman baru.
            {currentDebt > MAX_LOAN_CEILING && (
              <span> Batas eksposur kredit terlampaui — harap berkonsultasi dengan pengurus.</span>
            )}
          </div>
        </div>
      )}

      {/* 1. Header Plafon & Sisa Pinjaman */}
      <FinancialMetricsHeader
        maxCeiling={MAX_LOAN_CEILING}
        currentDebt={currentDebt}
        remainingCeiling={remainingCeiling}
      />

      {/* 2. Grid 2 Kolom: Kalkulator Simulasi & Riwayat Mutasi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-stretch">
        <div className="lg:col-span-7 flex flex-col">
          <LoanCalculatorCard
            maxLoan={remainingCeiling}
            initialAmount={10000000}
            initialTenor={12}
            onSubmitLoan={handleSubmitLoan}
          />
        </div>

        <div className="lg:col-span-5 flex flex-col">
          <SavingsLoanHistoryCard savedSimulations={savedSimulations} />
        </div>
      </div>

      {/* 3. Saldo Simpanan & Estimasi SHU Tahunan */}
      <SavingsShuCard
        simpananPokok={100000}
        simpananWajib={1200000}
        simpananSukarela={3500000}
        estimasiShu={425000}
      />
    </div>
  );
};
