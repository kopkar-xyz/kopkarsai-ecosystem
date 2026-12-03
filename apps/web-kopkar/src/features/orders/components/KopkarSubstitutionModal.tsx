import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { KopkarOrderItem } from '../data/kopkarOrdersData';
import { ModalPortal } from '../../../components/ui/ModalPortal';

export type AdjustmentMode = 'PARTIAL_QTY' | 'SUBSTITUTE' | 'REMOVE_REFUND';

export interface OrderAdjustmentPayload {
  orderId: string;
  itemId: string;
  mode: AdjustmentMode;
  newQty: number;
  replacementName?: string;
  newUnitPrice?: number;
  refundDelta: number;
  refundMethod: string;
  note: string;
}

interface KopkarSubstitutionModalProps {
  isOpen: boolean;
  onClose: () => void;
  orderId: string;
  item: KopkarOrderItem | null;
  onConfirmAdjustment: (payload: OrderAdjustmentPayload) => void;
}

export const KopkarSubstitutionModal: React.FC<KopkarSubstitutionModalProps> = ({
  isOpen,
  onClose,
  orderId,
  item,
  onConfirmAdjustment,
}) => {
  const [mode, setMode] = useState<AdjustmentMode>('PARTIAL_QTY');
  const [partialQty, setPartialQty] = useState(1);
  const [replacementName, setReplacementName] = useState('');
  const [replacementPrice, setReplacementPrice] = useState(0);
  const [refundMethod, setRefundMethod] = useState('Refund Manual Tunai Kasir');
  const [reasonNote, setReasonNote] = useState('');

  useEffect(() => {
    if (item && isOpen) {
      setMode(item.quantity > 1 ? 'PARTIAL_QTY' : 'SUBSTITUTE');
      setPartialQty(Math.max(1, item.quantity - 1));
      setReplacementName('');
      setReplacementPrice(item.price);
      setRefundMethod('Refund Manual Tunai Kasir');
      setReasonNote('');
    }
  }, [isOpen, item]);

  if (!isOpen || !item) return null;

  const originalSubtotal = item.price * item.quantity;
  const computedQty =
    mode === 'REMOVE_REFUND' ? 0 : mode === 'PARTIAL_QTY' ? Math.max(1, Math.min(item.quantity - 1, partialQty)) : item.quantity;
  const computedUnitPrice = mode === 'SUBSTITUTE' ? Math.max(0, replacementPrice) : item.price;
  const finalSubtotal = computedQty * computedUnitPrice;
  const refundDelta = Math.max(0, originalSubtotal - finalSubtotal);
  const extraCharge = Math.max(0, finalSubtotal - originalSubtotal);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const note =
      mode === 'PARTIAL_QTY'
        ? `Penyesuaian qty ${item.quantity}→${computedQty} pcs · Refund manual Rp ${refundDelta.toLocaleString('id-ID')} (${refundMethod})${reasonNote ? ` · ${reasonNote}` : ''}`
        : mode === 'SUBSTITUTE'
          ? `Ganti ke ${replacementName.trim() || 'Produk Pengganti'} (${computedQty}x @ Rp ${computedUnitPrice.toLocaleString('id-ID')})${refundDelta > 0 ? ` · Refund Rp ${refundDelta.toLocaleString('id-ID')}` : extraCharge > 0 ? ` · Tambah bayar Rp ${extraCharge.toLocaleString('id-ID')}` : ''}${reasonNote ? ` · ${reasonNote}` : ''}`
          : `Item dihapus · Refund penuh Rp ${originalSubtotal.toLocaleString('id-ID')} (${refundMethod})${reasonNote ? ` · ${reasonNote}` : ''}`;

    onConfirmAdjustment({
      orderId,
      itemId: item.id,
      mode,
      newQty: computedQty,
      replacementName: replacementName.trim() || undefined,
      newUnitPrice: computedUnitPrice,
      refundDelta,
      refundMethod,
      note,
    });
    onClose();
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn select-none"
      onClick={onClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-[460px] max-h-[92dvh] overflow-y-auto bg-white border border-[#EAE4D3] rounded-3xl shadow-2xl p-5 sm:p-6 space-y-4 text-xs"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <h2 className="text-[17.5px] font-semibold text-[#18221D]">Order Adjustment (Penyesuaian Stok)</h2>
            <p className="text-[11.5px] text-[#7A867E] mt-0.5">
              Ubah qty tersedia sebagian, ganti produk, atau hapus &amp; catat refund manual.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-[#FAF7EE] border border-[#EAE4D3] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3 rounded-2xl bg-[#FAF8F2] border border-[#EAE4D3] flex items-center justify-between gap-3">
          <div>
            <div className="font-semibold text-[#18221D]">{item.quantity} × {item.name}</div>
            <div className="text-[11px] text-[#7A867E]">@ Rp {item.price.toLocaleString('id-ID')}</div>
          </div>
          <span className="font-semibold tabular-nums">Rp {originalSubtotal.toLocaleString('id-ID')}</span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {([
            { key: 'PARTIAL_QTY', title: 'Kurangi Qty', desc: 'Stok tersisa sebagian', disabled: item.quantity <= 1 },
            { key: 'SUBSTITUTE', title: 'Ganti Produk', desc: 'Tukar menu lain', disabled: false },
            { key: 'REMOVE_REFUND', title: 'Hapus & Refund', desc: 'Batalkan item', disabled: false },
          ] as const).map((opt) => (
            <button
              key={opt.key}
              type="button"
              disabled={opt.disabled}
              onClick={() => setMode(opt.key)}
              className={`p-2.5 rounded-xl text-left border cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                mode === opt.key ? 'border-[#165239] bg-[#EAF4EE]/60' : 'border-[#EAE4D3] bg-white'
              }`}
            >
              <div className="text-[12px] font-semibold text-[#18221D]">{opt.title}</div>
              <div className="text-[10.5px] text-[#7A867E] mt-0.5">{opt.desc}</div>
            </button>
          ))}
        </div>

        {mode === 'PARTIAL_QTY' && (
          <div>
            <label className="block text-[11.5px] font-medium text-[#18221D] mb-1">
              Jumlah Final Tersedia (1 – {item.quantity - 1} pcs)
            </label>
            <input
              type="number"
              min={1}
              max={Math.max(1, item.quantity - 1)}
              value={partialQty}
              onChange={(e) => setPartialQty(Number(e.target.value) || 1)}
              className="w-full h-10 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] font-semibold"
            />
          </div>
        )}

        {mode === 'SUBSTITUTE' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11.5px] font-medium text-[#18221D] mb-1">Nama Produk Pengganti *</label>
              <input
                type="text"
                required
                value={replacementName}
                onChange={(e) => setReplacementName(e.target.value)}
                placeholder="cth: Roti Keju"
                className="w-full h-10 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]"
              />
            </div>
            <div>
              <label className="block text-[11.5px] font-medium text-[#18221D] mb-1">Harga Satuan Disepakati</label>
              <input
                type="number"
                min={0}
                value={replacementPrice}
                onChange={(e) => setReplacementPrice(Number(e.target.value) || 0)}
                className="w-full h-10 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] font-semibold"
              />
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11.5px] font-medium text-[#18221D] mb-1">Metode Penyelesaian Selisih / Refund (Manual)</label>
          <select
            value={refundMethod}
            onChange={(e) => setRefundMethod(e.target.value)}
            className="w-full h-10 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]"
          >
            <option value="Refund Manual Tunai Kasir">Refund Manual Tunai Kasir</option>
            <option value="Transfer Manual Admin">Transfer Manual Admin</option>
            <option value="Selisih Dibayar Tunai di Kasir">Selisih Dibayar Tunai di Kasir</option>
          </select>
        </div>

        <div>
          <label className="block text-[11.5px] font-medium text-[#18221D] mb-1">Catatan Kesepakatan Pembeli</label>
          <textarea
            rows={2}
            value={reasonNote}
            onChange={(e) => setReasonNote(e.target.value)}
            placeholder="cth: Pembeli setuju via WA ambil 1 pcs, selisih direfund tunai."
            className="w-full p-2.5 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]"
          />
        </div>

        <div className="p-3 rounded-xl bg-[#EAF4EE]/65 border border-[#B7DFC7] flex flex-wrap items-center justify-between gap-2 tabular-nums">
          <span>Total Item Final: <strong>Rp {finalSubtotal.toLocaleString('id-ID')}</strong></span>
          {refundDelta > 0 && (
            <span className="text-[#B91C1C] font-semibold">Refund Manual: Rp {refundDelta.toLocaleString('id-ID')}</span>
          )}
          {extraCharge > 0 && (
            <span className="text-[#165239] font-semibold">Selisih Tambah: Rp {extraCharge.toLocaleString('id-ID')}</span>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2 border-t border-[#F0EBDC]">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE4D3] font-medium cursor-pointer">
            Batal
          </button>
          <button type="submit" className="px-4 py-2 rounded-xl bg-[#165239] text-white font-semibold cursor-pointer">
            Simpan Order Adjustment
          </button>
        </div>
      </form>
      </div>
    </ModalPortal>
  );
};
