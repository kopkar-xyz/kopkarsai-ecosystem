import React from 'react';
import { Calendar, Store, Sparkles } from 'lucide-react';
import { DeliveryMethod } from '../../../types/order';

interface DeliveryStepPanelProps {
  customerName: string;
  customerNik: string;
  department: string;
  deliveryMethod: DeliveryMethod;
  onChangeDeliveryMethod: (method: DeliveryMethod) => void;
  deskLocation: string;
  onChangeDeskLocation: (loc: string) => void;
  hasPoItems?: boolean;
  poPickupDate?: string;
  onChangePoPickupDate?: (dateStr: string) => void;
  isGaRole: boolean;
  isGaPriority: boolean;
  onToggleGaPriority: (val: boolean) => void;
}

/**
 * DeliveryStepPanel — Langkah 1: Identitas Pemesan & Metode Pengambilan
 * Slicing 1:1 sesuai media_1795491886237_bf417914.png (2 row / 2 kolom side-by-side).
 * Budget: < 200 LOC.
 */
export const DeliveryStepPanel: React.FC<DeliveryStepPanelProps> = ({
  customerName,
  customerNik,
  department,
  hasPoItems = false,
  poPickupDate = '',
  onChangePoPickupDate,
  isGaRole,
  isGaPriority,
  onToggleGaPriority,
}) => {
  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  return (
    <div className="space-y-4 select-none">
      {/* 1. Pemesan Card */}
      <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 space-y-2.5 shadow-2xs">
        <h2 className="text-xs font-semibold text-[#8C827A] px-0.5">
          Pemesan
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 pt-0.5 text-xs">
          <div>
            <span className="text-[11px] text-[#8C827A] block mb-0.5">Nama</span>
            <span className="font-semibold text-xs sm:text-sm text-[#1A1615] block">
              {customerName}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#8C827A] block mb-0.5">NIK</span>
            <span className="font-semibold text-xs sm:text-sm text-[#1A1615] block font-mono">
              {customerNik}
            </span>
          </div>
          <div>
            <span className="text-[11px] text-[#8C827A] block mb-0.5">Departemen</span>
            <span className="font-semibold text-xs sm:text-sm text-[#1A1615] block">
              {department}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Lokasi Pengambilan (Semua barang diambil di KOPKARSAI) */}
      <div className="bg-white border border-[#EAE3D5] rounded-2xl p-5 space-y-3.5 shadow-2xs">
        <div className="flex items-center gap-3 p-3.5 rounded-xl bg-[#FAF6F0] border border-[#EAE3D5]">
          <Store className="w-5 h-5 text-[#83273B] shrink-0" />
          <div className="text-xs">
            <span className="font-bold text-[#1A1615] block">
              Pengambilan di Counter KOPKARSAI Lt. 2
            </span>
            <span className="text-[#665E60]">
              Seluruh pesanan diambil langsung di gerai KOPKARSAI dengan menunjukkan bukti pesanan / struk.
            </span>
          </div>
        </div>

        {hasPoItems && onChangePoPickupDate && (
          <div className="p-3.5 rounded-2xl bg-[#FFFBEB] border border-[#FDE68A] space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-[#92400E] inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                Tanggal Pengambilan Pre-Order (PO)
              </span>
              <span className="text-[10.5px] font-semibold text-[#B45309]">
                Batas Bayar 24 Jam (PO)
              </span>
            </div>
            <input
              type="date"
              min={tomorrow}
              value={poPickupDate || tomorrow}
              onChange={(e) => onChangePoPickupDate(e.target.value)}
              className="w-full h-10 px-3 bg-white border border-[#EAE3D5] rounded-xl text-xs font-semibold text-[#1A1615]"
            />
            <p className="text-[11px] text-[#78350F]">
              Pesanan PO disiapkan untuk pengambilan esok hari setelah pembayaran lunas (batas waktu bayar 24 jam).
            </p>
          </div>
        )}

        {/* Option Prioritas GA (hanya muncul bila role GA) */}
        {isGaRole && (
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FEF6DC] border border-[#E5A812]/50 text-xs cursor-pointer animate-fadeIn mt-2">
            <input
              type="checkbox"
              checked={isGaPriority}
              onChange={(e) => onToggleGaPriority(e.target.checked)}
              className="rounded accent-[#83273B] w-4 h-4 cursor-pointer"
            />
            <span className="font-semibold text-[#3A2A00] flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-[#E5A812]" /> Prioritas General Affairs (Pesanan Rapat Direksi / Kantor)
            </span>
          </label>
        )}
      </div>
    </div>
  );
};
