import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, Download, Eraser, PenTool, QrCode, UploadCloud } from 'lucide-react';

interface RegisterStep2PaymentProps {
  hasSignature: boolean;
  onSignatureChange: (dataUrl: string | null) => void;
  paymentProofName: string | null;
  fileError: string;
  onPaymentFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
}

const QR_MODULES: Array<[number, number]> = [
  [8, 1], [10, 1], [12, 1], [9, 2], [11, 2], [8, 3], [12, 3],
  [8, 5], [10, 5], [11, 5], [9, 6], [12, 6],
  [1, 8], [3, 8], [5, 8], [7, 8], [11, 8], [13, 8], [15, 8], [17, 8],
  [2, 9], [4, 9], [6, 9], [12, 9], [14, 9], [16, 9], [18, 9],
  [1, 10], [3, 10], [6, 10], [13, 10], [15, 10], [17, 10],
  [2, 11], [5, 11], [7, 11], [12, 11], [14, 11], [18, 11],
  [1, 12], [4, 12], [6, 12], [8, 12], [10, 12], [12, 12], [15, 12], [17, 12],
  [8, 14], [10, 14], [12, 14], [14, 14], [16, 14], [18, 14],
  [9, 15], [11, 15], [13, 15], [15, 15], [17, 15],
  [8, 16], [10, 16], [12, 16], [14, 16], [16, 16],
  [9, 17], [11, 17], [15, 17], [18, 17],
  [8, 18], [10, 18], [13, 18], [16, 18], [18, 18],
];

export const RegisterStep2Payment: React.FC<RegisterStep2PaymentProps> = ({
  hasSignature,
  onSignatureChange,
  paymentProofName,
  fileError,
  onPaymentFileChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.strokeStyle = '#18221D';
    ctx.lineWidth = 2.4;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  }, []);

  const getCoords = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    return {
      x: ((clientX - rect.left) / rect.width) * canvas.width,
      y: ((clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const startDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
  };

  const moveDraw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const endDraw = () => {
    if (!isDrawing) return;
    setIsDrawing(false);
    const canvas = canvasRef.current;
    if (canvas) {
      onSignatureChange(canvas.toDataURL('image/png'));
    }
  };

  const clearSignature = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    onSignatureChange(null);
  };

  const handleDownloadQris = () => {
    const svgEl = document.getElementById('kopkarsai-reg-qris-25k');
    if (!svgEl) return;
    const svgData = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'QRIS-KOPKARSAI-REGISTRASI-25000.svg';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* 1. Tanda Tangan Digital (TTD) */}
      <div className="p-4 rounded-2xl border border-[#EAE4D3] bg-white space-y-3 shadow-2xs">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-[#EAF4EE] text-[#065C2B] flex items-center justify-center">
              <PenTool className="w-3.5 h-3.5" />
            </span>
            <div>
              <span className="text-xs font-semibold text-[#18221D] block leading-tight">
                Tanda Tangan Digital (TTD) *
              </span>
              <span className="text-[11px] text-[#7A867E]">
                Goreskan tanda tangan Anda pada area kanvas di bawah
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasSignature && (
              <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#EAF4EE] text-[#15803D] text-[10.5px] font-semibold">
                <CheckCircle2 className="w-3 h-3" />
                Terekam
              </span>
            )}
            <button
              type="button"
              onClick={clearSignature}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#FEF2F2] hover:text-[#B91C1C] text-[11px] font-medium text-[#526058] cursor-pointer transition-colors"
            >
              <Eraser className="w-3 h-3" />
              <span>Ulangi TTD</span>
            </button>
          </div>
        </div>

        <div className="relative rounded-xl border border-[#DED5C3] bg-[#FAF8F2] overflow-hidden">
          {!hasSignature && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-[#9CA3AF] select-none">
              <span className="text-xs font-medium">Tanda tangan di sini</span>
              <div className="w-48 border-b border-dashed border-[#D5CEBC] mt-5" />
            </div>
          )}
          <canvas
            ref={canvasRef}
            width={560}
            height={160}
            onMouseDown={startDraw}
            onMouseMove={moveDraw}
            onMouseUp={endDraw}
            onMouseLeave={endDraw}
            onTouchStart={startDraw}
            onTouchMove={moveDraw}
            onTouchEnd={endDraw}
            className="relative z-10 w-full h-36 touch-none cursor-crosshair"
          />
        </div>
      </div>

      {/* 2. Pembayaran QRIS Rp 25.000 & Upload Bukti */}
      <div className="p-4 sm:p-5 rounded-2xl border border-[#B7DFC7] bg-[#F7FBF8] grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
        {/* Kiri: Kartu QRIS */}
        <div className="sm:col-span-5 flex flex-col items-center justify-center bg-white rounded-2xl border border-[#EAE4D3] p-4 shadow-2xs space-y-2.5">
          <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider uppercase text-[#065C2B]">
            <QrCode className="w-3.5 h-3.5" />
            <span>QRIS KOPKARSAI</span>
          </div>

          <svg
            id="kopkarsai-reg-qris-25k"
            viewBox="0 0 210 210"
            className="w-36 h-36 rounded-lg border border-[#F0EBDC] p-1 bg-white"
            aria-label="QRIS Pembayaran Rp 25.000"
          >
            <rect width="210" height="210" fill="#FFFFFF" />
            {/* 3 Finder Patterns */}
            <rect x="10" y="10" width="50" height="50" rx="6" fill="none" stroke="#18221D" strokeWidth="8" />
            <rect x="23" y="23" width="24" height="24" rx="3" fill="#18221D" />
            <rect x="150" y="10" width="50" height="50" rx="6" fill="none" stroke="#18221D" strokeWidth="8" />
            <rect x="163" y="23" width="24" height="24" rx="3" fill="#18221D" />
            <rect x="10" y="150" width="50" height="50" rx="6" fill="none" stroke="#18221D" strokeWidth="8" />
            <rect x="23" y="163" width="24" height="24" rx="3" fill="#18221D" />
            {/* Center Emblem */}
            <rect x="85" y="85" width="40" height="40" rx="8" fill="#165239" />
            <rect x="94" y="94" width="22" height="22" rx="4" fill="#F2C94C" />
            {/* QR Modules */}
            {QR_MODULES.map(([gx, gy], idx) => (
              <rect
                key={idx}
                x={10 + gx * 10}
                y={10 + gy * 10}
                width="8"
                height="8"
                rx="1.5"
                fill="#18221D"
              />
            ))}
          </svg>

          <div className="text-[10.5px] font-mono text-[#7A867E]">NMID: ID1026000425001</div>

          <button
            type="button"
            onClick={handleDownloadQris}
            className="w-full h-8 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] hover:bg-[#EAF4EE] text-[11.5px] font-semibold text-[#065C2B] cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Unduh QRIS</span>
          </button>
        </div>

        {/* Kanan: Nominal + Instruksi + Upload */}
        <div className="sm:col-span-7 space-y-3">
          <div className="rounded-xl bg-white border border-[#EAE4D3] p-3.5 flex items-center justify-between gap-3">
            <div>
              <span className="text-[11px] font-medium text-[#526058] block">
                Biaya Pendaftaran Anggota
              </span>
              <span className="text-xl font-bold text-[#065C2B] tabular-nums">
                Rp 25.000
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-[#EAF4EE] text-[#15803D] text-[11px] font-semibold">
              QRIS Instan
            </span>
          </div>

          <ol className="text-[11.5px] text-[#526058] space-y-1 pl-4 list-decimal">
            <li>Scan atau unduh QRIS KOPKARSAI di samping.</li>
            <li>Lakukan pembayaran tepat sebesar <strong className="text-[#18221D]">Rp 25.000</strong>.</li>
            <li>Unggah bukti pembayaran di bawah ini.</li>
          </ol>

          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-semibold text-[#18221D]">
              Upload Bukti Pembayaran (Rp 25.000) *
            </label>
            <label
              className={`flex items-center gap-3 px-3.5 py-3 rounded-xl border border-dashed cursor-pointer transition-colors ${
                paymentProofName
                  ? 'border-[#15803D] bg-[#EAF4EE]/60 text-[#15803D]'
                  : 'border-[#065C2B]/40 bg-white hover:bg-[#FAF8F2] text-[#526058]'
              }`}
            >
              {paymentProofName ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-[#15803D]" />
              ) : (
                <UploadCloud className="w-4 h-4 shrink-0 text-[#065C2B]" />
              )}
              <span className="text-xs font-medium truncate">
                {paymentProofName
                  ? paymentProofName
                  : 'Pilih foto / screenshot bukti bayar (JPEG/PNG/WebP, maks 3 MB)'}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={onPaymentFileChange}
                className="hidden"
              />
            </label>
            {fileError && <p className="text-xs text-[#B91C1C]">{fileError}</p>}
          </div>
        </div>
      </div>
    </div>
  );
};
