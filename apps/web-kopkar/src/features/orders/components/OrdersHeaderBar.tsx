import React from 'react';
import { Download, QrCode, Volume2, VolumeX } from 'lucide-react';

interface OrdersHeaderBarProps {
  isAdmin: boolean;
  isHead: boolean;
  isSupplier?: boolean;
  audioPlayed: boolean;
  audioEnabled?: boolean;
  audioVolume?: number;
  onToggleAudioEnabled?: () => void;
  onVolumeChange?: (vol: number) => void;
  onPlayAudio: () => void;
  onOpenQr: () => void;
  onExportCsv: () => void;
}

export const OrdersHeaderBar: React.FC<OrdersHeaderBarProps> = ({
  isAdmin,
  isHead,
  isSupplier = false,
  audioPlayed,
  audioEnabled = true,
  onToggleAudioEnabled,
  onPlayAudio,
  onOpenQr,
  onExportCsv,
}) => {
  return (
    <div className="px-4 py-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
      <div>
        <h2 className="text-[16px] sm:text-[18px] font-semibold text-[#18221D]">
          {isAdmin
            ? 'Pesanan Masuk, PO & Kasir Toko'
            : isHead
              ? 'Monitoring Pesanan & Checklist Harian'
              : 'Pesanan PO Masuk & Konfirmasi Mitra'}
        </h2>
        <p className="text-[12px] text-[#7A867E] mt-0.5">
          {isHead
            ? 'Checklist item rak toko, verifikasi QR pengambilan, dan konfirmasi PO katering H-1.'
            : isSupplier
              ? 'Daftar pesanan PO khusus produk Anda. Koordinasi harga & konfirmasi tetap via WhatsApp.'
              : 'Checklist item rak toko, verifikasi QR pengambilan, dan konfirmasi PO katering H-1.'}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
        {isAdmin && (
          <>
            <button
              type="button"
              onClick={() => {
                if (audioEnabled) {
                  onPlayAudio();
                } else {
                  onToggleAudioEnabled?.();
                }
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                onToggleAudioEnabled?.();
              }}
              title={audioEnabled ? 'Putar Audio Alert (klik kanan untuk mute)' : 'Aktifkan Audio Alert'}
              className="h-9 px-3.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#F3EDE0] text-[12px] font-medium text-[#526058] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              {audioEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-[#165239]" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#7A867E]" />
              )}
              <span className={audioPlayed ? 'text-[#165239] font-semibold' : ''}>
                {audioPlayed ? 'いらっしゃいませ!' : 'Audio Alert'}
              </span>
            </button>

            <button
              type="button"
              onClick={onOpenQr}
              className="w-full sm:w-auto order-first sm:order-none justify-center h-9 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
            >
              <QrCode className="w-3.5 h-3.5 shrink-0" />
              <span>Verifikasi / Scan QR</span>
            </button>
          </>
        )}

        {(isAdmin || isHead) && (
          <button
            type="button"
            onClick={onExportCsv}
            className="flex-1 sm:flex-initial justify-center h-9 px-4 rounded-xl bg-white hover:bg-[#FAF7EE] border border-[#EAE4D3] text-[#18221D] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap transition-colors"
          >
            <Download className="w-3.5 h-3.5 shrink-0 text-[#165239]" />
            <span>Ekspor Laporan</span>
          </button>
        )}
      </div>
    </div>
  );
};
