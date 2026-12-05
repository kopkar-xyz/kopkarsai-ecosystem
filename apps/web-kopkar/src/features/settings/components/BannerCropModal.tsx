import React, { useEffect, useRef, useState } from 'react';
import { Crop, X, ZoomIn } from 'lucide-react';
import { ModalPortal } from '../../../components/ui/ModalPortal';

interface BannerCropModalProps {
  isOpen: boolean;
  imageSrc: string;
  targetWidth: number;
  targetHeight: number;
  title: string;
  onClose: () => void;
  onConfirmCrop: (croppedDataUrl: string) => void;
}

export const BannerCropModal: React.FC<BannerCropModalProps> = ({
  isOpen,
  imageSrc,
  targetWidth,
  targetHeight,
  title,
  onClose,
  onConfirmCrop,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [offsetX, setOffsetX] = useState(0);
  const [offsetY, setOffsetY] = useState(0);

  useEffect(() => {
    if (!isOpen || !imageSrc) return;
    const img = new Image();
    img.onload = () => {
      imgRef.current = img;
      drawPreview(img, zoom, offsetX, offsetY);
    };
    img.src = imageSrc;
  }, [isOpen, imageSrc]);

  const drawPreview = (
    img: HTMLImageElement,
    z: number,
    ox: number,
    oy: number
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;

    const cw = canvas.width;
    const ch = canvas.height;
    ctx.clearRect(0, 0, cw, ch);

    const baseScale = Math.max(cw / img.width, ch / img.height);
    const scale = baseScale * z;
    const drawW = img.width * scale;
    const drawH = img.height * scale;
    const maxDx = Math.max(0, (drawW - cw) / 2);
    const maxDy = Math.max(0, (drawH - ch) / 2);
    const dx = (cw - drawW) / 2 + (ox / 100) * maxDx;
    const dy = (ch - drawH) / 2 + (oy / 100) * maxDy;

    ctx.drawImage(img, dx, dy, drawW, drawH);
  };

  useEffect(() => {
    if (imgRef.current) {
      drawPreview(imgRef.current, zoom, offsetX, offsetY);
    }
  }, [zoom, offsetX, offsetY]);

  if (!isOpen) return null;

  const handleConfirm = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    onConfirmCrop(canvas.toDataURL('image/jpeg', 0.9));
    onClose();
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/55 backdrop-blur-xs"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Crop Foto Banner"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-2xl bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-4 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#F0EBDC]">
            <div className="flex items-center gap-2">
              <Crop className="w-4 h-4 text-[#165239]" />
              <h3 className="text-[15px] font-medium text-[#18221D]">
                Crop {title} ({targetWidth}×{targetHeight} px)
              </h3>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-[#FAF7EE] text-[#526058] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="rounded-xl overflow-hidden border border-[#EAE4D3] bg-[#18221D] flex items-center justify-center">
            <canvas
              ref={canvasRef}
              width={targetWidth}
              height={targetHeight}
              className="w-full h-auto max-h-[300px] object-contain"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[11.5px] text-[#526058]">
            <label className="space-y-1">
              <span className="inline-flex items-center gap-1 font-medium">
                <ZoomIn className="w-3.5 h-3.5 text-[#165239]" /> Zoom ({zoom.toFixed(1)}x)
              </span>
              <input
                type="range"
                min={1}
                max={2.5}
                step={0.1}
                value={zoom}
                onChange={(e) => setZoom(Number(e.target.value))}
                className="w-full accent-[#165239]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium block">Geser Horizontal</span>
              <input
                type="range"
                min={-100}
                max={100}
                value={offsetX}
                onChange={(e) => setOffsetX(Number(e.target.value))}
                className="w-full accent-[#165239]"
              />
            </label>
            <label className="space-y-1">
              <span className="font-medium block">Geser Vertikal</span>
              <input
                type="range"
                min={-100}
                max={100}
                value={offsetY}
                onChange={(e) => setOffsetY(Number(e.target.value))}
                className="w-full accent-[#165239]"
              />
            </label>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F0EBDC]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[12px] font-medium text-[#526058] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              className="px-5 py-2 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium cursor-pointer"
            >
              Terapkan Hasil Crop
            </button>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
