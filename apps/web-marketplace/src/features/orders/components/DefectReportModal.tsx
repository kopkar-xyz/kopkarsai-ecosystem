import React, { useState } from 'react';
import { AlertTriangle, CheckCircle2, Upload, X } from 'lucide-react';
import { Order } from '../../../types/order';

export type DefectCategory = 'Basi' | 'Bau Asam' | 'Benda Asing' | 'Kemasan Rusak';

interface DefectReportModalProps {
  order: Order | null;
  onClose: () => void;
}

const STORAGE_KEY = 'kopkar_defect_reports_v1';

/**
 * Alur 2.4 (02-manajemen-produk.md):
 * Form pelaporan cacat produk oleh anggota pembeli (No Refund untuk makanan basah,
 * diteruskan ke supplier & admin koperasi untuk evaluasi mutu / sanksi).
 */
export const DefectReportModal: React.FC<DefectReportModalProps> = ({ order, onClose }) => {
  const [itemId, setItemId] = useState(order?.items[0]?.id ?? '');
  const [category, setCategory] = useState<DefectCategory>('Basi');
  const [description, setDescription] = useState('');
  const [photoPreview, setPhotoPreview] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  if (!order) return null;

  const selectedItem = order.items.find((i) => i.id === itemId) ?? order.items[0];

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setErrorMsg('Format foto harus JPG, PNG, atau WEBP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setErrorMsg('Ukuran foto maksimal 3 MB.');
      return;
    }
    setErrorMsg(null);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) {
      setErrorMsg('Tuliskan deskripsi singkat keluhan produk.');
      return;
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      list.unshift({
        id: `DEF-${Date.now().toString().slice(-6)}`,
        invoiceNumber: order.invoiceNumber,
        productName: selectedItem?.name ?? 'Produk',
        category,
        description: description.trim(),
        photoPreview,
        status: 'REPORTED_PENDING_ACTION',
        createdAt: new Date().toLocaleDateString('id-ID'),
      });
      localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    } catch {
      // Ignore storage error
    }
    setSubmitted(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white rounded-2xl border border-[#EAE3D5] p-5 sm:p-6 space-y-4 shadow-2xl text-xs"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[#EAE3D5]">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-[#B45309]" />
            <h3 className="font-heading text-base font-bold text-[#1A1615]">Laporkan Cacat Produk</h3>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-[#FAF6F0] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        {submitted ? (
          <div className="space-y-4 py-2 text-center">
            <div className="w-12 h-12 rounded-2xl bg-[#E5F3EB] text-[#2E6B4F] flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="font-bold text-sm text-[#1A1615]">Laporan Diterima untuk Evaluasi Mutu</p>
              <p className="text-[11.5px] text-[#665E60] leading-relaxed">
                Tiket <strong>REPORTED_PENDING_ACTION</strong> telah diteruskan ke mitra supplier dan Admin Koperasi. (Kebijakan makanan konsumsi basah: tidak ada refund uang.)
              </p>
            </div>
            <button type="button" onClick={onClose} className="w-full py-2.5 rounded-xl bg-[#83273B] text-white font-semibold cursor-pointer">
              Tutup
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-[#665E60] mb-1">Produk Bermasalah ({order.invoiceNumber})</label>
              <select value={itemId} onChange={(e) => setItemId(e.target.value)} className="w-full h-9 px-3 rounded-xl bg-[#FAF6F0] border border-[#EAE3D5]">
                {order.items.map((it) => (
                  <option key={it.id} value={it.id}>{it.name} ({it.quantity}x)</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#665E60] mb-1">Jenis Cacat *</label>
              <div className="grid grid-cols-2 gap-1.5">
                {(['Basi', 'Bau Asam', 'Benda Asing', 'Kemasan Rusak'] as DefectCategory[]).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`py-2 px-3 rounded-xl border font-medium cursor-pointer ${
                      category === cat ? 'bg-[#83273B] text-white border-[#83273B]' : 'bg-[#FAF6F0] border-[#EAE3D5] text-[#1A1615]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#665E60] mb-1">Deskripsi Singkat *</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Jelaskan kondisi makanan/kemasan..."
                className="w-full p-3 rounded-xl bg-[#FAF6F0] border border-[#EAE3D5]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#665E60] mb-1">Foto Bukti Cacat (Maks. 3 MB)</label>
              <label className="flex items-center justify-center gap-2 p-3 rounded-xl border border-dashed border-[#83273B]/40 bg-[#FAF6F0] cursor-pointer hover:bg-[#FDF0F3]">
                <Upload className="w-4 h-4 text-[#83273B]" />
                <span>{photoPreview ? 'Foto bukti terlampir (ganti)' : 'Unggah foto bukti'}</span>
                <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleFileChange} className="hidden" />
              </label>
            </div>

            {errorMsg && <p className="text-[11px] text-[#B91C1C] font-medium">{errorMsg}</p>}

            <p className="text-[11px] text-[#7A5908] bg-[#FEF9EA] border border-[#F5E0A3] p-2.5 rounded-xl">
              Sesuai kebijakan makanan konsumsi basah, tidak ada pengembalian uang; laporan digunakan sebagai dasar evaluasi mutu dan sanksi supplier.
            </p>

            <div className="flex justify-end gap-2 pt-2 border-t border-[#EAE3D5]">
              <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl border border-[#EAE3D5] cursor-pointer">
                Batal
              </button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-[#83273B] text-white font-semibold cursor-pointer">
                Kirim Laporan Cacat
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
