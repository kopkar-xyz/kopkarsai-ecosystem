import React, { useState } from 'react';
import { CheckCircle2, Printer, Receipt } from 'lucide-react';
import {
  loadReceiptSettings,
  saveReceiptSettings,
  type ReceiptSettingsConfig,
} from '../data/storeSettingsData';
import { logAdminChange } from '../../audit/data/adminChangeLog';
import { useKopkarRole } from '../../../app/auth/RoleContext';

export const ReceiptSettingsTab: React.FC = () => {
  const { currentUser } = useKopkarRole();
  const [rc, setRc] = useState<ReceiptSettingsConfig>(loadReceiptSettings);
  const [saved, setSaved] = useState(false);

  const update = <K extends keyof ReceiptSettingsConfig>(k: K, val: ReceiptSettingsConfig[K]) => {
    setRc((prev) => ({ ...prev, [k]: val }));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    saveReceiptSettings(rc);
    logAdminChange({
      scope: 'settings',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Simpan Pengaturan Struk',
      target: 'E-Nota & Thermal Settings',
      detail: `${rc.cooperativeName} · Lebar ${rc.paperWidth} · Mask NIK: ${rc.maskCustomerNik ? 'Ya' : 'Tidak'}`,
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  const maskedNik = rc.maskCustomerNik ? 'SAI-2024-***1' : 'SAI-2024-001';

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start text-xs">
      <form onSubmit={handleSave} className="xl:col-span-7 bg-white border border-[#EAE4D3] rounded-2xl p-5 space-y-4 shadow-xs">
        <div className="flex items-center gap-2 pb-2.5 border-b border-[#F0EBDC]">
          <Receipt className="w-4 h-4 text-[#165239]" />
          <div>
            <h2 className="text-[14.5px] font-semibold text-[#18221D]">Pengaturan Struk Digital (E-Nota)</h2>
            <p className="text-[11px] text-[#7A867E]">Perubahan hanya berlaku untuk transaksi baru (snapshot transaksi lama tetap terjaga)</p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-[#526058] mb-1">Nama Koperasi</label>
            <input type="text" value={rc.cooperativeName} onChange={(e) => update('cooperativeName', e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]" />
          </div>
          <div>
            <label className="block text-[11px] text-[#526058] mb-1">Nama Gerai / Unit</label>
            <input type="text" value={rc.outletName} onChange={(e) => update('outletName', e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]" />
          </div>
          <div>
            <label className="block text-[11px] text-[#526058] mb-1">Alamat Koperasi</label>
            <input type="text" value={rc.address} onChange={(e) => update('address', e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]" />
          </div>
          <div>
            <label className="block text-[11px] text-[#526058] mb-1">Telepon / Kontak</label>
            <input type="text" value={rc.phone} onChange={(e) => update('phone', e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]" />
          </div>
          <div>
            <label className="block text-[11px] text-[#526058] mb-1">Teks Logo / Header</label>
            <input type="text" value={rc.headerText} onChange={(e) => update('headerText', e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]" />
          </div>
          <div>
            <label className="block text-[11px] text-[#526058] mb-1">Ukuran &amp; Format Cetak</label>
            <select value={rc.paperWidth} onChange={(e) => update('paperWidth', e.target.value as ReceiptSettingsConfig['paperWidth'])} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] font-semibold">
              <option value="58mm">Thermal 58 mm (Hemat Kertas)</option>
              <option value="80mm">Thermal 80 mm (Standar Kasir)</option>
              <option value="A4">Digital / PDF (A4 Printer)</option>
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] text-[#526058] mb-1">Ucapan Terima Kasih</label>
            <input type="text" value={rc.thankYouText} onChange={(e) => update('thankYouText', e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]" />
          </div>
          <div>
            <label className="block text-[11px] text-[#526058] mb-1">Petunjuk Pengambilan</label>
            <input type="text" value={rc.pickupGuide} onChange={(e) => update('pickupGuide', e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]" />
          </div>
        </div>

        <div>
          <label className="block text-[11px] text-[#526058] mb-1">Teks Footer &amp; Info Tambahan</label>
          <input type="text" value={rc.footerText} onChange={(e) => update('footerText', e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]" />
        </div>

        <div className="grid grid-cols-2 gap-2.5 pt-1">
          {([
            { k: 'showLogo', label: 'Tampilkan Logo Koperasi' },
            { k: 'showCustomerInfo', label: 'Tampilkan Info Pembeli' },
            { k: 'maskCustomerNik', label: 'Samarkan Sebagian NIK' },
            { k: 'showQrCode', label: 'Tampilkan QR Pengambilan' },
          ] as const).map((opt) => (
            <label key={opt.k} className="inline-flex items-center gap-2 cursor-pointer text-[11.5px] text-[#18221D]">
              <input type="checkbox" checked={rc[opt.k]} onChange={(e) => update(opt.k, e.target.checked)} className="accent-[#165239]" />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>

        <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white font-semibold inline-flex items-center gap-2 cursor-pointer">
          {saved && <CheckCircle2 className="w-4 h-4" />}
          <span>{saved ? 'Pengaturan Struk Disimpan!' : 'Simpan Pengaturan Struk'}</span>
        </button>
      </form>

      {/* Live Preview Struk Digital */}
      <div className="xl:col-span-5 bg-[#FAF8F2] border border-[#EAE4D3] rounded-2xl p-4 space-y-3">
        <div className="flex items-center justify-between text-[11.5px] text-[#526058]">
          <span className="font-semibold">Pratinjau E-Nota ({rc.paperWidth})</span>
          <Printer className="w-4 h-4 text-[#165239]" />
        </div>
        <div className={`mx-auto bg-white border border-dashed border-[#C8BFB5] p-4 font-mono text-[11px] text-[#18221D] space-y-2 shadow-xs ${rc.paperWidth === '58mm' ? 'max-w-[230px]' : rc.paperWidth === '80mm' ? 'max-w-[300px]' : 'w-full'}`}>
          <div className="text-center border-b border-dashed border-[#DCD3C6] pb-2">
            {rc.showLogo && <div className="font-bold text-xs tracking-wide">{rc.logoText}</div>}
            <div className="font-bold">{rc.cooperativeName}</div>
            <div className="text-[10px] text-[#526058]">{rc.outletName}</div>
            <div className="text-[10px] text-[#7A867E]">{rc.address} · {rc.phone}</div>
            <div className="text-[10px] font-semibold mt-1">{rc.headerText}</div>
          </div>
          <div className="space-y-0.5 text-[10px]">
            <div className="flex justify-between"><span>No. Invoice</span><span>{rc.invoicePrefix}202612/0421</span></div>
            <div className="flex justify-between"><span>Jenis</span><span>Same-Day Order · QRIS</span></div>
            {rc.showCustomerInfo && (
              <div className="flex justify-between"><span>Pembeli</span><span>Alexander ({maskedNik})</span></div>
            )}
          </div>
          <div className="border-y border-dashed border-[#DCD3C6] py-1.5 space-y-1 text-[10.5px]">
            <div className="flex justify-between"><span>2x Nagasari</span><span>Rp 4.000</span></div>
            <div className="flex justify-between text-[#165239]"><span>Diskon Anggota (13%)</span><span>-Rp 520</span></div>
            <div className="flex justify-between font-bold text-[11.5px] pt-1"><span>TOTAL LUNAS</span><span>Rp 3.480</span></div>
          </div>
          {rc.showQrCode && (
            <div className="text-center py-1 text-[10px] text-[#526058]">
              [ QR CODE: SAI-QR-0421 ]
            </div>
          )}
          <div className="text-center text-[10px] text-[#526058] pt-1 border-t border-dashed border-[#DCD3C6]">
            <div>{rc.pickupGuide}</div>
            <div className="font-semibold text-[#18221D] mt-1">{rc.thankYouText}</div>
            <div className="text-[9.5px] text-[#7A867E] mt-0.5">{rc.footerText}</div>
          </div>
        </div>
      </div>
    </div>
  );
};
