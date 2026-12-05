import React, { useState } from 'react';
import { Check, Copy, Download, Printer, X } from 'lucide-react';
import { Order } from '../../../types/order';
import { maskNik, openPrintableReceiptWindow } from '../../../lib/printReceipt';

interface OrderReceiptModalProps {
  order: Order | null;
  onClose: () => void;
}

/**
 * OrderReceiptModal — E-Nota Digital, QR Pengambilan, Unduh PDF & Cetak Thermal 58/80mm
 */
export const OrderReceiptModal: React.FC<OrderReceiptModalProps> = ({ order, onClose }) => {
  const [paper, setPaper] = useState<'80mm' | '58mm' | 'A4'>('80mm');
  const [copied, setCopied] = useState(false);

  if (!order) return null;
  const formatPrice = (val: number) => 'Rp ' + val.toLocaleString('id-ID');
  const isPo = order.items.some((i) => i.deliveryType === 'PO_H1');

  const handleCopyInvoice = () => {
    navigator.clipboard?.writeText(order.invoiceNumber);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handlePrint = (targetPaper: '80mm' | '58mm' | 'A4') => {
    openPrintableReceiptWindow(
      {
        invoiceNumber: order.invoiceNumber,
        createdAt: order.createdAt,
        customerName: order.customerName,
        customerNik: order.customerNik,
        department: order.department,
        orderKindLabel: isPo ? 'Pre-Order (PO)' : 'Same-Day Order',
        deliveryMethodLabel: order.deliveryMethod === 'MEJA_KERJA' ? 'Antar ke meja' : 'Ambil mandiri',
        locationLabel: order.deliveryLocationNote || 'Counter Lantai 2',
        pickupDate: order.poPickupDate,
        paymentMethodLabel: 'QRIS KOPKARSAI (Lunas)',
        qrCodeToken: order.qrCodeToken,
        totalAmount: order.totalAmount,
        items: order.items,
      },
      targetPaper,
      false
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto animate-fadeIn select-none"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-[400px] bg-[#FFFDF9] border border-[#EAE3D5] rounded-3xl shadow-2xl p-5 sm:p-6 relative my-auto animate-scaleUp text-[#1A1615]"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-[#F2ECE1] hover:bg-[#EAE3D5] flex items-center justify-center text-[#1A1615] transition-colors cursor-pointer"
          aria-label="Tutup tiket"
        >
          <X className="w-4 h-4" />
        </button>

        {/* 1. Header Koperasi & Tiket */}
        <div className="text-center pt-1 pb-2.5">
          <span className="text-[10px] font-bold tracking-widest uppercase text-[#8C827A] block">
            KOPERASI KARYAWAN PT SAI · COUNTER LT. 2
          </span>
          <h2 className="font-brush text-2xl sm:text-[26px] font-bold text-[#83273B] tracking-tight leading-tight mt-0.5">
            Bukti Pesanan &amp; Struk
          </h2>
          <div className="mt-1 inline-flex items-center gap-1.5">
            <span className="font-mono text-xs text-[#665E60]">{order.invoiceNumber}</span>
            <button
              type="button"
              onClick={handleCopyInvoice}
              className="p-1 rounded-md hover:bg-[#FAF6F0] text-[#83273B] cursor-pointer"
              title="Salin Nomor Invoice"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#2E6B4F]" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* 2. Ringkasan Bukti Pengambilan (Tanpa Scan QR) */}
        <div className="my-2 rounded-xl border border-[#EAE3D5] bg-[#FAF6F0] px-3.5 py-2.5 text-center space-y-0.5">
          <div className="text-[11px] font-semibold text-[#165239]">
            Tunjukkan Bukti Pesanan / Struk Ini Saat Pengambilan
          </div>
          <div className="font-mono text-[10.5px] text-[#665E60]">
            No. Referensi: {order.invoiceNumber}
          </div>
        </div>

        <div className="border-b border-dashed border-[#DCD3C6] my-3" />

        <div className="space-y-1.5 text-xs">
          <div className="flex justify-between gap-2">
            <span className="text-[#8C827A]">Pembeli</span>
            <span className="font-semibold text-right">{order.customerName} ({maskNik(order.customerNik)})</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#8C827A]">Jenis &amp; Bayar</span>
            <span className="font-semibold text-right">{isPo ? 'Pre-Order PO' : 'Same-Day'} · QRIS</span>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-[#8C827A]">Serah</span>
            <span className="font-semibold text-[#83273B] text-right">
              {order.deliveryMethod === 'MEJA_KERJA' ? 'Antar ke meja' : 'Ambil mandiri'} · {order.deliveryLocationNote || 'Counter Lt. 2'}
            </span>
          </div>
          {order.poPickupDate && (
            <div className="flex justify-between gap-2">
              <span className="text-[#8C827A]">Tanggal Ambil PO</span>
              <span className="font-semibold text-[#83273B]">{order.poPickupDate}</span>
            </div>
          )}
        </div>

        <div className="border-b border-dashed border-[#DCD3C6] my-3" />

        <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
          {order.items.map((item) => (
            <div key={item.id} className="flex items-start justify-between gap-2 text-xs">
              <div className="flex items-start gap-2 min-w-0">
                <span className="inline-flex items-center justify-center min-w-[24px] h-5 px-1 rounded-md bg-[#F2ECE1] text-[10px] font-bold shrink-0">
                  {item.quantity}×
                </span>
                <div className="min-w-0">
                  <span className="font-semibold block truncate">{item.name}</span>
                  {item.note && <span className="text-[10px] text-[#8C827A] italic block">{item.note}</span>}
                </div>
              </div>
              <span className="font-medium tabular-nums shrink-0">{formatPrice(item.price * item.quantity)}</span>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between pt-3 pb-3 border-t border-dashed border-[#DCD3C6] mt-3">
          <span className="text-xs font-bold">Total lunas</span>
          <span className="font-brush text-2xl font-bold text-[#83273B] leading-none">
            {formatPrice(order.totalAmount)}
          </span>
        </div>

        {/* Pilihan Format Cetak Thermal / PDF */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between gap-1.5 text-[11px]">
            <span className="text-[#8C827A] font-medium">Format cetak:</span>
            <div className="inline-flex gap-1">
              {(['58mm', '80mm', 'A4'] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setPaper(fmt)}
                  className={`px-2 py-1 rounded-lg border cursor-pointer font-semibold ${
                    paper === fmt ? 'bg-[#83273B] text-white border-[#83273B]' : 'bg-white border-[#EAE3D5] text-[#665E60]'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => handlePrint(paper)}
              className="py-2.5 rounded-xl border border-[#EAE3D5] bg-white hover:bg-[#FAF6F0] text-[#1A1615] font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#83273B]" />
              <span>Cetak ({paper})</span>
            </button>
            <button
              type="button"
              onClick={() => handlePrint('A4')}
              className="py-2.5 rounded-xl border border-[#EAE3D5] bg-white hover:bg-[#FAF6F0] text-[#1A1615] font-semibold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-[#83273B]" />
              <span>Unduh PDF</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl bg-[#83273B] hover:bg-[#6e1e2f] text-white font-semibold text-xs cursor-pointer shadow-xs"
          >
            Selesai &amp; tutup
          </button>
        </div>
      </div>
    </div>
  );
};
