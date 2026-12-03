import React, { useState, useEffect } from 'react';
import { Building2, Check, Copy, QrCode } from 'lucide-react';
import { PaymentMethod } from '../../../types/order';
import { QrisPaymentBox } from './QrisPaymentBox';
import { PaymentProofUploadBox } from './PaymentProofUploadBox';

interface PaymentStepPanelProps {
  totalAmount: number;
  paymentMethod: PaymentMethod;
  onChangePaymentMethod: (method: PaymentMethod) => void;
  proofImage?: string;
  onUploadProof: (base64Image: string) => void;
}

interface StoreBankAccount {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
}

function loadStoreBankAccount(): StoreBankAccount {
  try {
    const raw = localStorage.getItem('kopkar_store_settings_v1');
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoreBankAccount>;
      if (parsed.bankName && parsed.accountNumber && parsed.accountHolder) {
        return {
          bankName: parsed.bankName,
          accountNumber: parsed.accountNumber,
          accountHolder: parsed.accountHolder,
        };
      }
    }
  } catch {
    // ignore storage parse failure
  }
  return {
    bankName: 'Bank Mandiri',
    accountNumber: '123-00-4567890-1',
    accountHolder: 'KOPKARSAI',
  };
}

/**
 * PaymentStepPanel — Langkah 2: Batas Waktu, Metode Bayar (Transfer Bank / QRIS) & Upload Bukti Bayar
 * Budget: < 200 LOC.
 */
export const PaymentStepPanel: React.FC<PaymentStepPanelProps> = ({
  totalAmount,
  paymentMethod,
  onChangePaymentMethod,
  proofImage,
  onUploadProof,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(1795);
  const [copiedRek, setCopiedRek] = useState(false);
  const bankInfo = loadStoreBankAccount();
  const isTransfer = paymentMethod === 'TRANSFER_MANDIRI';

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (totalSeconds: number) => {
    const m = Math.floor(totalSeconds / 60);
    const s = totalSeconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const handleCopyAccount = async () => {
    try {
      await navigator.clipboard.writeText(bankInfo.accountNumber);
      setCopiedRek(true);
      setTimeout(() => setCopiedRek(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4 select-none">
      {/* 1. Batas Waktu Pembayaran Card */}
      <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 space-y-1.5 shadow-2xs">
        <span className="text-xs font-semibold text-[#8C827A] block px-0.5">
          Batas waktu pembayaran
        </span>
        <span className="font-mono text-2xl sm:text-3xl font-bold text-[#D97706] tracking-wider block px-0.5">
          {formatTimer(secondsLeft)}
        </span>
      </div>

      {/* 2. Metode Bayar Card (Transfer Bank & QRIS) */}
      <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <span className="text-xs font-semibold text-[#8C827A]">Pilih metode bayar</span>
          <div className="inline-flex rounded-xl bg-[#FAF6F0] p-1 border border-[#EAE3D5]">
            <button
              type="button"
              onClick={() => onChangePaymentMethod('TRANSFER_MANDIRI')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                isTransfer
                  ? 'bg-[#83273B] text-white shadow-xs'
                  : 'text-[#665E60] hover:text-[#1A1615]'
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              <span>Transfer Bank</span>
            </button>
            <button
              type="button"
              onClick={() => onChangePaymentMethod('QRIS_MANDIRI')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                !isTransfer
                  ? 'bg-[#83273B] text-white shadow-xs'
                  : 'text-[#665E60] hover:text-[#1A1615]'
              }`}
            >
              <QrCode className="w-3.5 h-3.5" />
              <span>QRIS</span>
            </button>
          </div>
        </div>

        {isTransfer ? (
          <div className="rounded-xl bg-[#FAF6F0] border border-[#EAE3D5] p-4 space-y-3 text-xs animate-fadeIn">
            <div className="flex items-center justify-between">
              <span className="text-[#8C827A]">Bank Tujuan</span>
              <span className="font-semibold text-[#1A1615]">{bankInfo.bankName}</span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[#8C827A]">Nomor Rekening</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-sm text-[#1A1615] tabular-nums">
                  {bankInfo.accountNumber}
                </span>
                <button
                  type="button"
                  onClick={handleCopyAccount}
                  className="px-2 py-1 rounded-lg bg-white border border-[#EAE3D5] hover:bg-[#F3EDE0] text-[11px] font-medium text-[#83273B] inline-flex items-center gap-1 cursor-pointer"
                >
                  {copiedRek ? <Check className="w-3 h-3 text-[#2E6B4F]" /> : <Copy className="w-3 h-3" />}
                  <span>{copiedRek ? 'Tersalin' : 'Salin'}</span>
                </button>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-[#8C827A]">Atas Nama</span>
              <span className="font-semibold text-[#1A1615]">{bankInfo.accountHolder}</span>
            </div>
            <div className="pt-2.5 border-t border-[#EAE3D5] flex items-center justify-between">
              <span className="text-[#8C827A]">Nominal Transfer</span>
              <span className="font-bold text-sm text-[#83273B] tabular-nums">
                Rp {totalAmount.toLocaleString('id-ID')}
              </span>
            </div>
            <p className="text-[11px] text-[#665E60] leading-relaxed">
              Transfer sesuai nominal di atas lalu unggah foto/screenshot bukti transfer di bawah ini untuk diverifikasi kasir koperasi.
            </p>
          </div>
        ) : (
          <QrisPaymentBox totalAmount={totalAmount} />
        )}
      </div>

      {/* 3. Unggah Bukti Pembayaran Card */}
      <PaymentProofUploadBox proofImage={proofImage} onUploadProof={onUploadProof} />
    </div>
  );
};
