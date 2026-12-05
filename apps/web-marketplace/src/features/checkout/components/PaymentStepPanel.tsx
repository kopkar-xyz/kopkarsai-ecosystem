import React, { useState, useEffect } from 'react';
import { QrCode } from 'lucide-react';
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

/**
 * PaymentStepPanel — Langkah 2: Batas Waktu, Pembayaran QRIS & Upload Bukti Bayar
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

  useEffect(() => {
    if (paymentMethod !== 'QRIS_MANDIRI') {
      onChangePaymentMethod('QRIS_MANDIRI');
    }
  }, [paymentMethod, onChangePaymentMethod]);

  useEffect(() => {
    const timer = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="space-y-4 select-none">
      {/* 1. Batas Waktu Card */}
      <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 space-y-2 shadow-2xs">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-xs font-semibold text-[#8C827A]">Batas waktu bayar</span>
          <span className="text-[11px] font-semibold text-[#D97706]">Bayar sebelum habis</span>
        </div>
        <span className="font-mono text-2xl sm:text-3xl font-bold text-[#D97706] tracking-wider block px-0.5">
          {formatTimer(secondsLeft)}
        </span>
      </div>

      {/* 2. Metode Bayar Card (QRIS) */}
      <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 space-y-4 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
          <span className="text-xs font-semibold text-[#8C827A]">Metode pembayaran</span>
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#83273B] text-white text-xs font-semibold shadow-xs">
            <QrCode className="w-3.5 h-3.5" />
            <span>QRIS KOPKARSAI</span>
          </span>
        </div>

        <QrisPaymentBox totalAmount={totalAmount} />
      </div>

      {/* 3. Unggah Bukti Pembayaran Card */}
      <PaymentProofUploadBox proofImage={proofImage} onUploadProof={onUploadProof} />
    </div>
  );
};
