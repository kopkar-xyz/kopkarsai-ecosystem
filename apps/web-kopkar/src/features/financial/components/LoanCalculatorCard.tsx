import React, { useMemo, useState } from 'react';
import { ArrowRight, Calculator, ChevronDown, ChevronUp, Download, Lock } from 'lucide-react';
import { formatCurrencyIDR } from '../../../lib/utils';
import { exportToExcel } from '../../../lib/exportExcel';

interface LoanCalculatorCardProps {
  maxLoan?: number;
  initialAmount?: number;
  initialTenor?: number;
  onExportCsv?: () => void;
  onSubmitLoan?: (amount: number, tenor: number, purpose: string, dsrPercent: number) => void;
}

interface AmortizationRow {
  month: number;
  principal: number;
  interest: number;
  total: number;
  remainingPrincipal: number;
}

export const LoanCalculatorCard: React.FC<LoanCalculatorCardProps> = ({
  maxLoan = 35000000,
  initialAmount = 10000000,
  initialTenor = 12,
  onExportCsv,
  onSubmitLoan,
}) => {
  const isLimitReached = maxLoan <= 0;
  const safeMax = Math.max(1000000, maxLoan);
  const [rawAmount, setRawAmount] = useState(Math.min(initialAmount, safeMax));
  const [tenor, setTenor] = useState(initialTenor);
  const [purpose, setPurpose] = useState('Kebutuhan Pendidikan Keluarga');
  const [showAmortization, setShowAmortization] = useState(false);

  const amount = isLimitReached ? 0 : Math.min(rawAmount, maxLoan);
  const principalPerMonth = amount > 0 ? Math.round(amount / tenor) : 0;
  const interestPerMonth = amount > 0 ? Math.round(amount * 0.01) : 0;
  const totalMonthlyPayroll = principalPerMonth + interestPerMonth;
  const estimatedThpPercent = amount > 0 ? Math.round((totalMonthlyPayroll / 6500000) * 100) : 0;
  const isSafeRatio = estimatedThpPercent <= 30;
  const presets = [5000000, 10000000, 15000000, 25000000].filter((p) => p <= maxLoan);

  const amortizationRows = useMemo<AmortizationRow[]>(() => {
    if (amount <= 0) return [];
    const rows: AmortizationRow[] = [];
    let balance = amount;
    for (let m = 1; m <= tenor; m++) {
      const principal = m === tenor ? balance : principalPerMonth;
      balance = Math.max(0, balance - principal);
      rows.push({
        month: m,
        principal,
        interest: interestPerMonth,
        total: principal + interestPerMonth,
        remainingPrincipal: balance,
      });
    }
    return rows;
  }, [amount, tenor, principalPerMonth, interestPerMonth]);

  const handleExport = () => {
    if (isLimitReached) return;
    if (onExportCsv) {
      onExportCsv();
      return;
    }
    exportToExcel(
      `simulasi_sinjam_${amount}`,
      'Simulasi & Amortisasi SinJam',
      [
        { header: 'Bulan Ke-', value: (r) => r.monthLabel },
        { header: 'Angsuran Pokok (Rp)', value: (r) => r.principal },
        { header: 'Jasa Koperasi 1% (Rp)', value: (r) => r.interest },
        { header: 'Total Cicilan (Rp)', value: (r) => r.total },
        { header: 'Sisa Pokok (Rp)', value: (r) => r.remainingPrincipal },
      ],
      amortizationRows.map((r) => ({
        monthLabel: `Bulan ${r.month}`,
        principal: r.principal,
        interest: r.interest,
        total: r.total,
        remainingPrincipal: r.remainingPrincipal,
      })),
      [
        `Nominal Simulasi: ${formatCurrencyIDR(amount)} · Tenor: ${tenor} Bulan · Estimasi Beban THP: ~${estimatedThpPercent}% · Keperluan: ${purpose}`,
        'DISCLAIMER RESMI (KK-BR-010): SIMULASI INI BERSIFAT INDIKATIF DAN BUKAN MERUPAKAN PERSETUJUAN PINJAMAN. Nilai angsuran dan potongan gaji dapat berubah berdasarkan verifikasi Pengurus Koperasi.',
      ]
    );
  };

  return (
    <div className="h-full bg-white border border-[#EAE4D3] rounded-2xl p-5 sm:p-6 flex flex-col justify-between gap-5 select-none shadow-2xs">
      <div className="space-y-4">
        {/* Header Kalkulator */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
              <Calculator className="w-[18px] h-[18px]" />
            </div>
            <div>
              <h2 className="text-[16px] font-medium text-[#18221D]">
                Kalkulator Simulasi Pinjaman
              </h2>
              <p className="text-[11.5px] text-[#7A867E]">
                Hitung estimasi cicilan bulanan &amp; jadwal amortisasi sebelum pengajuan awal
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isLimitReached}
            onClick={handleExport}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#F3EDE0] disabled:opacity-50 text-[12px] font-medium text-[#18221D] cursor-pointer disabled:cursor-not-allowed shrink-0"
          >
            <Download className="w-3.5 h-3.5 text-[#165239]" />
            <span>Export Excel</span>
          </button>
        </div>

        {/* Nominal Pengajuan + Preset Cepat */}
        <div className="space-y-2.5">
          <div className="flex flex-wrap justify-between items-baseline gap-2">
            <span className="text-[12.5px] font-medium text-[#526058]">Nominal Pengajuan</span>
            <span className="text-[22px] font-medium text-[#165239] tabular-nums">
              {formatCurrencyIDR(amount)}
            </span>
          </div>
          <input
            type="range"
            min={1000000}
            max={safeMax}
            step={500000}
            disabled={isLimitReached}
            value={Math.max(1000000, amount)}
            onChange={(e) => setRawAmount(Number(e.target.value))}
            aria-label="Nominal Pengajuan"
            className="w-full accent-[#165239] h-2 bg-[#FAF7EE] rounded-lg cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#7A867E]">
            <span>
              {isLimitReached
                ? 'Sisa plafon Rp 0 (batas Rp 50.000.000 tercapai)'
                : `Min Rp 1.000.000 · Maks ${formatCurrencyIDR(maxLoan)}`}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  disabled={isLimitReached}
                  onClick={() => setRawAmount(p)}
                  className={`px-2 py-0.5 rounded-lg border text-[11px] cursor-pointer transition-colors disabled:opacity-50 ${
                    amount === p
                      ? 'bg-[#165239] border-[#165239] text-white'
                      : 'bg-[#FAF8F2] border-[#EAE4D3] text-[#526058] hover:text-[#18221D]'
                  }`}
                >
                  Rp {p / 1000000} Jt
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Pilihan Tenor Angsuran */}
        <div className="space-y-2">
          <span className="block text-[12.5px] font-medium text-[#526058]">Pilihan Tenor Angsuran</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {[3, 6, 12, 24].map((t) => (
              <button
                key={t}
                type="button"
                disabled={isLimitReached}
                onClick={() => setTenor(t)}
                className={`py-2 rounded-xl text-[12.5px] font-medium transition-colors cursor-pointer border disabled:opacity-50 disabled:cursor-not-allowed ${
                  tenor === t
                    ? 'bg-[#165239] text-white border-[#165239]'
                    : 'bg-[#FAF8F2] text-[#526058] border-[#EAE4D3] hover:text-[#18221D]'
                }`}
              >
                {t} Bulan
              </button>
            ))}
          </div>
        </div>

        {/* Rincian Cicilan Bulanan */}
        <div className="p-4 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <span className="text-[11px] text-[#7A867E] block">Angsuran Pokok / Bulan</span>
              <span className="text-[14.5px] font-medium text-[#18221D] tabular-nums mt-0.5 block">
                {formatCurrencyIDR(principalPerMonth)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#7A867E] block">Jasa Koperasi (1% flat)</span>
              <span className="text-[14.5px] font-medium text-[#18221D] tabular-nums mt-0.5 block">
                {formatCurrencyIDR(interestPerMonth)}
              </span>
            </div>
            <div>
              <span className="text-[11px] text-[#7A867E] block">Total Cicilan / Bulan</span>
              <span className="text-[15px] font-medium text-[#165239] tabular-nums mt-0.5 block">
                {formatCurrencyIDR(totalMonthlyPayroll)}
              </span>
            </div>
          </div>
          <div className="pt-2.5 border-t border-[#EAE4D3] flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-[#526058]">Estimasi rasio cicilan terhadap gaji (THP):</span>
            <span
              className={`px-2 py-0.5 rounded-md font-medium ${
                isSafeRatio ? 'bg-[#EAF4EE] text-[#15803D]' : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              ~{estimatedThpPercent}% ({isSafeRatio ? 'Aman · <= 30% THP' : 'Tinggi · > 30% THP'})
            </span>
          </div>
        </div>

        {/* Toggle Tabel Amortisasi Bulanan */}
        {!isLimitReached && (
          <div className="rounded-xl border border-[#EAE4D3] overflow-hidden">
            <button
              type="button"
              onClick={() => setShowAmortization((v) => !v)}
              className="w-full px-3.5 py-2.5 bg-[#FAF8F2] hover:bg-[#F3EDE0] flex items-center justify-between text-[12px] font-medium text-[#165239] cursor-pointer"
            >
              <span>Jadwal Amortisasi ({tenor} Bulan)</span>
              {showAmortization ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showAmortization && (
              <div className="max-h-48 overflow-y-auto border-t border-[#EAE4D3]">
                <table className="w-full text-left text-[11px]">
                  <thead className="bg-[#FAF8F2] text-[#526058] sticky top-0 border-b border-[#EAE4D3]">
                    <tr>
                      <th className="py-2 px-3 font-medium">Bulan</th>
                      <th className="py-2 px-3 font-medium text-right">Pokok</th>
                      <th className="py-2 px-3 font-medium text-right">Jasa</th>
                      <th className="py-2 px-3 font-medium text-right">Total</th>
                      <th className="py-2 px-3 font-medium text-right">Sisa Pokok</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EBDC] tabular-nums">
                    {amortizationRows.map((row) => (
                      <tr key={row.month} className="hover:bg-[#FAF8F2]/60">
                        <td className="py-1.5 px-3 text-[#526058]">Bulan {row.month}</td>
                        <td className="py-1.5 px-3 text-right">{formatCurrencyIDR(row.principal)}</td>
                        <td className="py-1.5 px-3 text-right text-[#7A867E]">{formatCurrencyIDR(row.interest)}</td>
                        <td className="py-1.5 px-3 text-right font-medium text-[#165239]">{formatCurrencyIDR(row.total)}</td>
                        <td className="py-1.5 px-3 text-right text-[#526058]">{formatCurrencyIDR(row.remainingPrincipal)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Input Keperluan Simulasi */}
        <div className="space-y-1.5">
          <label className="block text-[12.5px] font-medium text-[#526058]">Catatan Keperluan</label>
          <input
            type="text"
            disabled={isLimitReached}
            value={purpose}
            onChange={(e) => setPurpose(e.target.value)}
            placeholder="Contoh: Biaya pendidikan, renovasi, atau kebutuhan keluarga"
            className="w-full bg-white border border-[#EAE4D3] rounded-xl px-3.5 py-2 text-[12.5px] text-[#18221D] focus:outline-none focus:border-[#165239] disabled:bg-[#F5F2E9]"
          />
        </div>
      </div>

      {/* Tombol Kirim Pengajuan Awal */}
      <button
        type="button"
        disabled={isLimitReached}
        onClick={() => onSubmitLoan?.(amount, tenor, purpose, estimatedThpPercent)}
        className="w-full py-2.5 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] disabled:bg-[#D5CECB] text-white text-[13px] font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:cursor-not-allowed"
      >
        {isLimitReached ? (
          <>
            <Lock className="w-4 h-4" />
            <span>Pengajuan Diblokir (Plafon Maksimal Rp 50 Juta Tercapai)</span>
          </>
        ) : (
          <>
            <span>Simpan Hasil Simulasi ({formatCurrencyIDR(amount)} · {tenor} Bln)</span>
            <ArrowRight size={15} />
          </>
        )}
      </button>
    </div>
  );
};
