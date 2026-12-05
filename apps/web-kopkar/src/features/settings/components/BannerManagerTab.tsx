import React, { useState } from 'react';
import { CheckCircle2, Image as ImageIcon, RotateCcw, UploadCloud } from 'lucide-react';
import { BannerCropModal } from './BannerCropModal';

export interface BannerSettings {
  dashboardImage: string;
  gatewayImage: string;
  promoTitle: string;
  discountPctText: string;
  bundlingInfoText: string;
  subText: string;
}

const STORAGE_KEY = 'kopkar_banner_settings_v1';

export const DEFAULT_BANNER_SETTINGS: BannerSettings = {
  dashboardImage: '',
  gatewayImage: '',
  promoTitle: 'Get Special Offer',
  discountPctText: '40%',
  bundlingInfoText: 'Tersedia Paket Bundling Sarapan & Shift Hemat',
  subText: 'Semua Produk Toko Koperasi & Bundling | T&C Applied',
};

export function loadBannerSettings(): BannerSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      return { ...DEFAULT_BANNER_SETTINGS, ...JSON.parse(raw) };
    }
  } catch {
    // Ignore storage error
  }
  return DEFAULT_BANNER_SETTINGS;
}

export function saveBannerSettings(next: BannerSettings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage error
  }
}

export const BannerManagerTab: React.FC = () => {
  const [settings, setSettings] = useState<BannerSettings>(loadBannerSettings);
  const [saved, setSaved] = useState(false);
  const [cropTarget, setCropTarget] = useState<{
    slot: 'dashboardImage' | 'gatewayImage';
    src: string;
    width: number;
    height: number;
    title: string;
  } | null>(null);

  const handleFileUpload = (
    slot: 'dashboardImage' | 'gatewayImage',
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      if (!result) return;
      setCropTarget({
        slot,
        src: result,
        width: 1280,
        height: slot === 'dashboardImage' ? 400 : 720,
        title: slot === 'dashboardImage' ? 'Banner Dashboard' : 'Foto Banner Gateway',
      });
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();
    saveBannerSettings(settings);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <form onSubmit={handleSaveAll} className="space-y-4">
      {/* 1. Manajemen 2 Foto Banner (Dashboard & Gateway) */}
      <div className="bg-white border border-[#EAE4D3] rounded-2xl p-5 space-y-4 shadow-xs">
        <div>
          <h2 className="text-[14.5px] font-semibold text-[#18221D]">
            Manajemen 2 Foto Banner (Dashboard &amp; Gateway)
          </h2>
          <p className="text-[11.5px] text-[#7A867E] mt-0.5">
            Unggah foto lalu sesuaikan crop agar tampil proporsional (<code className="text-[#165239]">full-stretch cover</code>) tanpa terpotong acak.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Slot 1: Dashboard Banner */}
          <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2]/60 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold text-[#18221D]">
                  1. Foto Banner Dashboard
                </div>
                <div className="text-[11px] text-[#165239] font-medium">
                  Ketentuan: Rasio 16:5 · 1280×400 px (JPEG/PNG/WebP, maks 3 MB)
                </div>
              </div>
              {settings.dashboardImage && (
                <button
                  type="button"
                  onClick={() => setSettings((p) => ({ ...p, dashboardImage: '' }))}
                  className="text-[11px] text-[#B91C1C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              )}
            </div>

            <div className="h-32 rounded-xl overflow-hidden border border-[#EAE4D3] bg-[#165239]/10 flex items-center justify-center">
              {settings.dashboardImage ? (
                <img
                  src={settings.dashboardImage}
                  alt="Preview Banner Dashboard"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center text-[11.5px] text-[#7A867E] flex flex-col items-center gap-1">
                  <ImageIcon className="w-5 h-5 text-[#165239]" />
                  <span>Menggunakan Ilustrasi Default Kyoto Heritage</span>
                </div>
              )}
            </div>

            <label className="w-full h-9 rounded-xl border border-dashed border-[#165239]/40 bg-white hover:bg-[#EAF4EE]/50 text-[12px] font-medium text-[#165239] flex items-center justify-center gap-1.5 cursor-pointer">
              <UploadCloud className="w-4 h-4" />
              <span>Upload &amp; Crop Foto Dashboard</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileUpload('dashboardImage', e)}
                className="hidden"
              />
            </label>
          </div>

          {/* Slot 2: Gateway Photo */}
          <div className="rounded-xl border border-[#EAE4D3] bg-[#FAF8F2]/60 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <div className="text-[13px] font-semibold text-[#18221D]">
                  2. Foto Banner Portal Gateway
                </div>
                <div className="text-[11px] text-[#165239] font-medium">
                  Ketentuan: Rasio 16:9 · 1280×720 px (JPEG/PNG/WebP, maks 3 MB)
                </div>
              </div>
              {settings.gatewayImage && (
                <button
                  type="button"
                  onClick={() => setSettings((p) => ({ ...p, gatewayImage: '' }))}
                  className="text-[11px] text-[#B91C1C] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" /> Reset
                </button>
              )}
            </div>

            <div className="h-32 rounded-xl overflow-hidden border border-[#EAE4D3] bg-[#165239]/10 flex items-center justify-center">
              {settings.gatewayImage ? (
                <img
                  src={settings.gatewayImage}
                  alt="Preview Foto Gateway"
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="text-center text-[11.5px] text-[#7A867E] flex flex-col items-center gap-1">
                  <ImageIcon className="w-5 h-5 text-[#165239]" />
                  <span>Menggunakan Foto Default Gateway</span>
                </div>
              )}
            </div>

            <label className="w-full h-9 rounded-xl border border-dashed border-[#165239]/40 bg-white hover:bg-[#EAF4EE]/50 text-[12px] font-medium text-[#165239] flex items-center justify-center gap-1.5 cursor-pointer">
              <UploadCloud className="w-4 h-4" />
              <span>Upload &amp; Crop Foto Gateway</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(e) => handleFileUpload('gatewayImage', e)}
                className="hidden"
              />
            </label>
          </div>
        </div>
      </div>

      {/* 2. Informasi Persentase Diskon & Info Paket Bundling pada Banner */}
      <div className="bg-white border border-[#EAE4D3] rounded-2xl p-5 space-y-3.5 shadow-xs">
        <h2 className="text-[14.5px] font-semibold text-[#18221D]">
          Informasi Promo &amp; Bundling di Banner
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label className="text-[12px] text-[#526058] block mb-1">
              Judul Promo Banner
            </label>
            <input
              type="text"
              value={settings.promoTitle}
              onChange={(e) => setSettings((p) => ({ ...p, promoTitle: e.target.value }))}
              className="w-full h-10 px-3.5 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl text-[13px]"
            />
          </div>
          <div>
            <label className="text-[12px] text-[#526058] block mb-1">
              Besaran Persen Diskon (contoh: 40% atau s/d 25%)
            </label>
            <input
              type="text"
              value={settings.discountPctText}
              onChange={(e) => setSettings((p) => ({ ...p, discountPctText: e.target.value }))}
              className="w-full h-10 px-3.5 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl text-[13px]"
            />
          </div>
        </div>
        <div>
          <label className="text-[12px] text-[#526058] block mb-1">
            Info Paket Bundling di Banner
          </label>
          <input
            type="text"
            value={settings.bundlingInfoText}
            onChange={(e) => setSettings((p) => ({ ...p, bundlingInfoText: e.target.value }))}
            className="w-full h-10 px-3.5 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl text-[13px]"
          />
        </div>
        <div>
          <label className="text-[12px] text-[#526058] block mb-1">
            Keterangan Tambahan Banner
          </label>
          <input
            type="text"
            value={settings.subText}
            onChange={(e) => setSettings((p) => ({ ...p, subText: e.target.value }))}
            className="w-full h-10 px-3.5 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl text-[13px]"
          />
        </div>
      </div>

      <button
        type="submit"
        className="px-5 py-2.5 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12.5px] font-semibold inline-flex items-center gap-2 cursor-pointer"
      >
        {saved && <CheckCircle2 className="w-4 h-4" />}
        <span>{saved ? 'Banner & Foto Tersimpan!' : 'Simpan Banner & Foto'}</span>
      </button>

      {cropTarget && (
        <BannerCropModal
          isOpen={Boolean(cropTarget)}
          imageSrc={cropTarget.src}
          targetWidth={cropTarget.width}
          targetHeight={cropTarget.height}
          title={cropTarget.title}
          onClose={() => setCropTarget(null)}
          onConfirmCrop={(croppedUrl) => {
            setSettings((prev) => {
              const next = { ...prev, [cropTarget.slot]: croppedUrl };
              saveBannerSettings(next);
              return next;
            });
          }}
        />
      )}
    </form>
  );
};
