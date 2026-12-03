import React, { useState } from 'react';
import { CheckCircle2, Eye, Tag } from 'lucide-react';
import { formatCurrencyIDR } from '../../../lib/utils';
import { logAdminChange } from '../../audit/data/adminChangeLog';
import { ConfirmActionModal } from '../../../components/ui/ConfirmActionModal';

export type DiscountVisibilityTarget = 'ALL' | 'MEMBER_ONLY' | 'GA_ONLY';

interface ProductDiscountConfig {
  enabled: boolean;
  promoType: 'REGULAR' | 'FLASH_SALE';
  promoName: string;
  visibleTo: DiscountVisibilityTarget;
  originalPrice: number;
  generalDiscountPct: number;
  memberDiscountPct: number;
  promoQuota: number;
  maxPerAccount: number;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
}

interface ProductDetailDiscountCardProps {
  productId: string;
  productName?: string;
  sellingPrice: number;
  isReadOnly?: boolean;
  actorName?: string;
  actorRole?: string;
}

const STORAGE_KEY = 'kopkar_product_discounts_v1';

const VISIBILITY_LABELS: Record<DiscountVisibilityTarget, string> = {
  ALL: 'Semua Pembeli (Umum 10% · Anggota Aktif mendapat potongan lebih besar)',
  MEMBER_ONLY: 'Khusus Anggota Koperasi Aktif (wajib masuk dengan NIK)',
  GA_ONLY: 'Khusus Pesanan Prioritas General Affairs (GA)',
};

function loadDiscount(productId: string, sellingPrice: number): ProductDiscountConfig {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, ProductDiscountConfig>;
      if (parsed[productId]) {
        return {
          ...parsed[productId],
          promoType: parsed[productId].promoType ?? 'REGULAR',
          promoName: parsed[productId].promoName ?? 'Promo Reguler Koperasi',
          visibleTo: parsed[productId].visibleTo ?? 'ALL',
          startTime: parsed[productId].startTime ?? '07:00',
          endTime: parsed[productId].endTime ?? '17:00',
        };
      }
    }
  } catch {
    // Ignore storage read error
  }
  return {
    enabled: false,
    promoType: 'REGULAR',
    promoName: 'Promo Reguler Koperasi',
    visibleTo: 'ALL',
    originalPrice: sellingPrice,
    generalDiscountPct: 10,
    memberDiscountPct: 13,
    promoQuota: 20,
    maxPerAccount: 3,
    startDate: '2026-12-01',
    endDate: '2026-12-31',
    startTime: '07:00',
    endTime: '17:00',
  };
}

export const ProductDetailDiscountCard: React.FC<ProductDetailDiscountCardProps> = ({
  productId,
  productName = productId,
  sellingPrice,
  isReadOnly = false,
  actorName = 'Admin Toko',
  actorRole = 'Admin Toko',
}) => {
  const [cfg, setCfg] = useState<ProductDiscountConfig>(() => loadDiscount(productId, sellingPrice));
  const [saved, setSaved] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const memberPrice = Math.round(cfg.originalPrice * (1 - cfg.memberDiscountPct / 100));
  const generalPrice = Math.round(cfg.originalPrice * (1 - cfg.generalDiscountPct / 100));

  const persistSave = () => {
    if (isReadOnly) return;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const all = raw ? (JSON.parse(raw) as Record<string, ProductDiscountConfig>) : {};
      all[productId] = cfg;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    } catch {
      // Ignore storage write error
    }
    logAdminChange({
      scope: 'products',
      actorName,
      actorRole,
      action: 'Atur Diskon Produk',
      target: productName,
      detail: `${cfg.enabled ? 'Aktif' : 'Nonaktif'} · Umum ${cfg.generalDiscountPct}% / Anggota ${cfg.memberDiscountPct}% · Jam ${cfg.startTime}-${cfg.endTime} · Sasaran: ${VISIBILITY_LABELS[cfg.visibleTo]}`,
    });
    setSaved(true);
    setConfirmOpen(false);
    setTimeout(() => setSaved(false), 2200);
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!isReadOnly) setConfirmOpen(true);
      }}
      className="space-y-4 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F0EBDC]">
        <div className="flex items-center gap-2">
          <Tag className="w-4 h-4 text-[#165239]" />
          <span className="font-medium text-[13.5px] text-[#18221D]">
            Pengaturan Diskon &amp; Jadwal Promo
          </span>
        </div>
        <label className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] cursor-pointer">
          <input
            type="checkbox"
            disabled={isReadOnly}
            checked={cfg.enabled}
            onChange={(e) => setCfg({ ...cfg, enabled: e.target.checked })}
            className="w-4 h-4 accent-[#165239]"
          />
          <span className="text-[12px] font-medium text-[#18221D]">Aktifkan Diskon Etalase</span>
        </label>
      </div>

      {/* Bagian 1: Program & Target Pembeli */}
      <div className="p-3.5 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] space-y-3">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#7A867E]">
          Program &amp; Target Pembeli
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11.5px] font-medium text-[#526058] mb-1">Jenis Promosi</label>
            <select
              disabled={isReadOnly}
              value={cfg.promoType}
              onChange={(e) => setCfg({ ...cfg, promoType: e.target.value as 'REGULAR' | 'FLASH_SALE' })}
              className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium text-[#18221D]"
            >
              <option value="REGULAR">Diskon Reguler Bertingkat</option>
              <option value="FLASH_SALE">Promo Kilat (Berbatas Jam &amp; Kuota)</option>
            </select>
          </div>
          <div>
            <label className="block text-[11.5px] font-medium text-[#526058] mb-1">Nama Program Promo</label>
            <input
              type="text"
              disabled={isReadOnly}
              value={cfg.promoName}
              onChange={(e) => setCfg({ ...cfg, promoName: e.target.value })}
              placeholder="Contoh: Promo Kilat Shift Pagi"
              className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] text-[#18221D]"
            />
          </div>
          <div className="sm:col-span-2">
            <label className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#526058] mb-1">
              <Eye className="w-3.5 h-3.5 text-[#165239]" />
              <span>Sasaran Penerima Promo</span>
            </label>
            <select
              disabled={isReadOnly}
              value={cfg.visibleTo}
              onChange={(e) => setCfg({ ...cfg, visibleTo: e.target.value as DiscountVisibilityTarget })}
              className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium text-[#18221D]"
            >
              <option value="ALL">{VISIBILITY_LABELS.ALL}</option>
              <option value="MEMBER_ONLY">{VISIBILITY_LABELS.MEMBER_ONLY}</option>
              <option value="GA_ONLY">{VISIBILITY_LABELS.GA_ONLY}</option>
            </select>
          </div>
        </div>
      </div>

      {/* Bagian 2: Besaran Diskon & Kuota */}
      <div className="p-3.5 rounded-xl bg-[#FAF8F2]/60 border border-[#EAE4D3] space-y-3">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#7A867E]">
          Besaran Diskon &amp; Kuota
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div className="col-span-2 sm:col-span-1">
            <label className="block text-[11.5px] text-[#526058] mb-1">Harga Normal</label>
            <input type="number" disabled={isReadOnly} value={cfg.originalPrice} onChange={(e) => setCfg({ ...cfg, originalPrice: Number(e.target.value) || 0 })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium tabular-nums" />
          </div>
          <div>
            <label className="block text-[11.5px] text-[#526058] mb-1">Diskon Umum (%)</label>
            <input type="number" min={0} max={80} disabled={isReadOnly || cfg.visibleTo !== 'ALL'} value={cfg.generalDiscountPct} onChange={(e) => setCfg({ ...cfg, generalDiscountPct: Number(e.target.value) || 0 })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium tabular-nums disabled:opacity-50" />
          </div>
          <div>
            <label className="block text-[11.5px] text-[#526058] mb-1">Diskon Anggota (%)</label>
            <input type="number" min={0} max={80} disabled={isReadOnly} value={cfg.memberDiscountPct} onChange={(e) => setCfg({ ...cfg, memberDiscountPct: Number(e.target.value) || 0 })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium text-[#165239] tabular-nums" />
          </div>
          <div>
            <label className="block text-[11.5px] text-[#526058] mb-1">Kuota Promo</label>
            <input type="number" min={0} disabled={isReadOnly} value={cfg.promoQuota} onChange={(e) => setCfg({ ...cfg, promoQuota: Number(e.target.value) || 0 })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium tabular-nums" />
          </div>
          <div>
            <label className="block text-[11.5px] text-[#526058] mb-1">Maks. / Akun</label>
            <input type="number" min={1} disabled={isReadOnly} value={cfg.maxPerAccount} onChange={(e) => setCfg({ ...cfg, maxPerAccount: Number(e.target.value) || 1 })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12.5px] font-medium tabular-nums" />
          </div>
        </div>
      </div>

      {/* Bagian 3: Periode Berlaku */}
      <div className="p-3.5 rounded-xl bg-[#FAF8F2]/60 border border-[#EAE4D3] space-y-3">
        <div className="text-[11px] font-medium uppercase tracking-wider text-[#7A867E]">
          Periode Berlaku
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11.5px] text-[#526058] mb-1">Mulai Tanggal</label>
            <input type="date" disabled={isReadOnly} value={cfg.startDate} onChange={(e) => setCfg({ ...cfg, startDate: e.target.value })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12px]" />
          </div>
          <div>
            <label className="block text-[11.5px] text-[#526058] mb-1">Berakhir Tanggal</label>
            <input type="date" disabled={isReadOnly} value={cfg.endDate} onChange={(e) => setCfg({ ...cfg, endDate: e.target.value })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12px]" />
          </div>
          <div>
            <label className="block text-[11.5px] text-[#526058] mb-1">Jam Mulai</label>
            <input type="time" disabled={isReadOnly} value={cfg.startTime} onChange={(e) => setCfg({ ...cfg, startTime: e.target.value })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12px]" />
          </div>
          <div>
            <label className="block text-[11.5px] text-[#526058] mb-1">Jam Selesai</label>
            <input type="time" disabled={isReadOnly} value={cfg.endTime} onChange={(e) => setCfg({ ...cfg, endTime: e.target.value })} className="w-full h-9 px-3 rounded-xl bg-white border border-[#EAE4D3] text-[12px]" />
          </div>
        </div>
      </div>

      <div className="p-3 rounded-xl bg-[#EAF4EE]/60 border border-[#CFE3D6] flex flex-wrap items-center justify-between gap-2">
        <span>
          Pratinjau Harga Promo:{' '}
          {cfg.visibleTo === 'ALL' && (
            <>
              Umum <strong>{formatCurrencyIDR(generalPrice)}</strong> ·{' '}
            </>
          )}
          {cfg.visibleTo === 'GA_ONLY' ? 'Prioritas GA' : 'Anggota Aktif'}{' '}
          <strong className="text-[#165239]">{formatCurrencyIDR(memberPrice)}</strong> ({cfg.startTime}–{cfg.endTime})
        </span>
        {!isReadOnly && (
          <button
            type="submit"
            className="px-4 py-1.5 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white font-medium cursor-pointer inline-flex items-center gap-1.5"
          >
            {saved && <CheckCircle2 className="w-3.5 h-3.5" />}
            <span>{saved ? 'Tersimpan' : 'Simpan Diskon'}</span>
          </button>
        )}
      </div>

      <ConfirmActionModal
        isOpen={confirmOpen}
        title={`Simpan Pengaturan Diskon — ${productName}?`}
        description={`Diskon (${cfg.enabled ? 'Aktif' : 'Nonaktif'}) berlaku ${cfg.startDate} s.d. ${cfg.endDate} pukul ${cfg.startTime}–${cfg.endTime} dengan sasaran ${VISIBILITY_LABELS[cfg.visibleTo]}.`}
        confirmLabel="Ya, Simpan Diskon"
        onConfirm={persistSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </form>
  );
};
