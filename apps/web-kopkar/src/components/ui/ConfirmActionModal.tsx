import React from 'react';
import { ModalPortal } from './ModalPortal';
import { AlertTriangle } from 'lucide-react';

interface ConfirmActionModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'primary' | 'danger' | 'warning';
  eyebrow?: string;
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmActionModal: React.FC<ConfirmActionModalProps> = ({
  isOpen,
  title,
  description,
  confirmLabel = 'Ya, Lanjutkan',
  cancelLabel = 'Batal',
  tone = 'primary',
  eyebrow = 'Konfirmasi Tindakan Admin',
  onConfirm,
  onCancel,
}) => {
  if (!isOpen) return null;

  const btnTone =
    tone === 'danger'
      ? 'bg-[#B91C1C] hover:bg-[#991B1B] text-white'
      : tone === 'warning'
        ? 'bg-[#B45309] hover:bg-[#92400E] text-white'
        : 'bg-[#165239] hover:bg-[#12422E] text-white';

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-fadeIn select-none"
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-white border border-[#EAE4D3] p-5 sm:p-6 shadow-2xl space-y-4"
      >
        <div className="flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              tone === 'danger'
                ? 'bg-[#FEF2F2] text-[#B91C1C]'
                : tone === 'warning'
                  ? 'bg-[#FEF3C7] text-[#B45309]'
                  : 'bg-[#EAF4EE] text-[#165239]'
            }`}
          >
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-[#165239]">
              {eyebrow}
            </span>
            <h3 className="text-[16.5px] font-semibold text-[#18221D] mt-0.5 leading-snug">
              {title}
            </h3>
            <p className="text-[12.5px] text-[#526058] mt-1.5 leading-relaxed">{description}</p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#F0EBDC]">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF7EE] hover:bg-[#F3EFE2] text-[12.5px] font-medium text-[#526058] cursor-pointer"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`px-4 py-2 rounded-xl text-[12.5px] font-semibold cursor-pointer transition-colors ${btnTone}`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
      </div>
    </ModalPortal>
  );
};
