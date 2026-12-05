import React, { useMemo, useState } from 'react';
import {
  Eye,
  HelpCircle,
  Package,
  Plus,
  Search,
  ShoppingBag,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useKopkarRole } from '../app/auth/RoleContext';
import { TablePagination } from '../components/ui/TablePagination';
import { formatCurrencyIDR } from '../lib/utils';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { PaketDiskonFormView } from '../features/promos/components/PaketDiskonFormView';
import { PromoTokoFormView } from '../features/promos/components/PromoTokoFormView';
import {
  formatDateTimeLabel,
  getCampaignStatus,
  getPromoSelectableProducts,
  loadPromoCampaigns,
  savePromoCampaigns,
  type PromoCampaign,
  type PromoCampaignType,
} from '../features/promos/data/promoCampaignStore';

type ViewScreen = 'LIST' | 'FORM_TOKO' | 'FORM_PAKET';
type TypeTab = 'ALL' | PromoCampaignType;

const PERF_TOOLTIPS = {
  sales: 'Total nilai penjualan kotor dari semua pesanan yang menggunakan promosi.',
  orders: 'Total pesanan karyawan yang memakai Promo Toko atau Paket Diskon.',
  unitsSold: 'Total jumlah unit produk yang terjual melalui promosi.',
  buyers: 'Total karyawan unik yang bertransaksi menggunakan promosi.',
};

export const PromosManagementView: React.FC = () => {
  const { currentUser } = useKopkarRole();
  const isAdmin = currentUser.role === 'ADMIN_TOKO';
  const isReadOnly = !isAdmin;

  const [campaigns, setCampaigns] = useState<PromoCampaign[]>(loadPromoCampaigns);
  const [screen, setScreen] = useState<ViewScreen>('LIST');
  const [editingCampaign, setEditingCampaign] = useState<PromoCampaign | null>(null);

  const [typeTab, setTypeTab] = useState<TypeTab>('ALL');
  const [searchBy, setSearchBy] = useState<'NAME' | 'PRODUCT'>('NAME');
  const [query, setQuery] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;

  const products = useMemo(() => getPromoSelectableProducts(), []);
  const productMap = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);

  const persistCampaigns = (next: PromoCampaign[]) => {
    setCampaigns(next);
    savePromoCampaigns(next);
  };

  const handleSaveCampaign = (saved: PromoCampaign) => {
    const exists = campaigns.some((c) => c.id === saved.id);
    const next = exists
      ? campaigns.map((c) => (c.id === saved.id ? saved : c))
      : [saved, ...campaigns];
    persistCampaigns(next);
    logAdminChange({
      scope: 'products',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: exists ? 'Perbarui Promosi' : 'Buat Promosi Baru',
      target: saved.name,
      detail: `${saved.type === 'PROMO_TOKO' ? 'Promo Toko' : 'Paket Diskon'} (${formatDateTimeLabel(saved.startAt)} - ${formatDateTimeLabel(saved.endAt)})`,
    });
    setEditingCampaign(null);
    setScreen('LIST');
  };

  const scopedForPerf = useMemo(
    () => (typeTab === 'ALL' ? campaigns : campaigns.filter((c) => c.type === typeTab)),
    [campaigns, typeTab]
  );

  const perfTotals = useMemo(
    () =>
      scopedForPerf.reduce(
        (acc, c) => {
          acc.sales += c.stats.sales;
          acc.orders += c.stats.orders;
          acc.unitsSold += c.stats.unitsSold;
          acc.buyers += c.stats.buyers;
          return acc;
        },
        { sales: 0, orders: 0, unitsSold: 0, buyers: 0 }
      ),
    [scopedForPerf]
  );

  const filteredCampaigns = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedForPerf.filter((c) => {
      if (dateFilter) {
        const startD = c.startAt.slice(0, 10);
        const endD = c.endAt.slice(0, 10);
        if (dateFilter < startD || dateFilter > endD) return false;
      }
      if (!q) return true;
      if (searchBy === 'NAME') return c.name.toLowerCase().includes(q);
      const ids =
        c.type === 'PROMO_TOKO'
          ? c.products.map((p) => p.productId)
          : c.paketProductIds ?? [];
      return ids.some((id) =>
        (productMap.get(id)?.name ?? '').toLowerCase().includes(q)
      );
    });
  }, [scopedForPerf, query, searchBy, dateFilter, productMap]);

  if (screen === 'FORM_TOKO') {
    return (
      <PromoTokoFormView
        initialCampaign={editingCampaign}
        products={products}
        isReadOnly={isReadOnly}
        onCancel={() => {
          setEditingCampaign(null);
          setScreen('LIST');
        }}
        onSave={handleSaveCampaign}
      />
    );
  }

  if (screen === 'FORM_PAKET') {
    return (
      <PaketDiskonFormView
        initialCampaign={editingCampaign}
        products={products}
        isReadOnly={isReadOnly}
        onCancel={() => {
          setEditingCampaign(null);
          setScreen('LIST');
        }}
        onSave={handleSaveCampaign}
      />
    );
  }

  return (
    <div className="space-y-4 animate-fadeIn select-none">
      {/* 1. Performa Promosi — 4 Kartu KPI KOPKARSAI */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] sm:text-[12px] font-normal text-[#526058]">
              <span>Penjualan Promo</span>
              <span title={PERF_TOOLTIPS.sales} className="text-[#7A867E] cursor-help">
                <HelpCircle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-[20px] sm:text-[24px] font-normal text-[#165239] leading-tight mt-1 tabular-nums truncate">
              {formatCurrencyIDR(perfTotals.sales)}
            </div>
            <div className="text-[10.5px] sm:text-[11px] font-normal text-[#15803D] mt-1 truncate">
              vs 7 Hari Terakhir +12.4%
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] sm:text-[12px] font-normal text-[#526058]">
              <span>Pesanan</span>
              <span title={PERF_TOOLTIPS.orders} className="text-[#7A867E] cursor-help">
                <HelpCircle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-[22px] sm:text-[26px] font-normal text-[#18221D] leading-tight mt-1 tabular-nums">
              {perfTotals.orders}
            </div>
            <div className="text-[10.5px] sm:text-[11px] font-normal text-[#7A867E] mt-1 truncate">
              vs 7 Hari Terakhir +8.0%
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[#165239] flex items-center justify-center shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] sm:text-[12px] font-normal text-[#526058]">
              <span>Jumlah Terjual</span>
              <span title={PERF_TOOLTIPS.unitsSold} className="text-[#7A867E] cursor-help">
                <HelpCircle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-[22px] sm:text-[26px] font-normal text-[#B45309] leading-tight mt-1 tabular-nums">
              {perfTotals.unitsSold}
            </div>
            <div className="text-[10.5px] sm:text-[11px] font-normal text-[#7A867E] mt-1 truncate">
              vs 7 Hari Terakhir +10.2%
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
            <Package className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
          <div className="min-w-0">
            <div className="flex items-center gap-1 text-[11px] sm:text-[12px] font-normal text-[#526058]">
              <span>Pembeli</span>
              <span title={PERF_TOOLTIPS.buyers} className="text-[#7A867E] cursor-help">
                <HelpCircle className="w-3.5 h-3.5" />
              </span>
            </div>
            <div className="text-[22px] sm:text-[26px] font-normal text-[#18221D] leading-tight mt-1 tabular-nums">
              {perfTotals.buyers}
            </div>
            <div className="text-[10.5px] sm:text-[11px] font-normal text-[#7A867E] mt-1 truncate">
              vs 7 Hari Terakhir +6.5%
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* 2. Buat Diskon — 2 Kartu (Promo Toko & Paket Diskon) khusus Admin Toko */}
      {isAdmin && (
        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 space-y-3.5 shadow-2xs">
        <div className="pb-2.5 border-b border-[#F0EBDC]">
          <h2 className="text-[16px] sm:text-[17.5px] font-medium text-[#18221D]">
            Buat Diskon Promosi
          </h2>
          <p className="text-[12px] font-normal text-[#7A867E] mt-0.5">
            Buat diskon sendiri untuk meningkatkan penjualan toko koperasi &amp; mitra.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <div className="rounded-2xl border border-[#EAE4D3] bg-[#FAF8F2] hover:border-[#165239]/40 p-4 flex items-center justify-between gap-4 transition-colors">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
                <Tag className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[14px] font-medium text-[#18221D]">Promo Toko</h3>
                <p className="text-[12px] text-[#7A867E] mt-0.5">
                  Buat diskon persen atau nominal untuk produkmu
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingCampaign(null);
                setScreen('FORM_TOKO');
              }}
              className="h-9 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat</span>
            </button>
          </div>

          <div className="rounded-2xl border border-[#EAE4D3] bg-[#FAF8F2] hover:border-[#B45309]/40 p-4 flex items-center justify-between gap-4 transition-colors">
            <div className="flex items-start gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-[14px] font-medium text-[#18221D]">Paket Diskon</h3>
                <p className="text-[12px] text-[#7A867E] mt-0.5">
                  Buat diskon paket produk untuk meningkatkan pembelian di toko
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingCampaign(null);
                setScreen('FORM_PAKET');
              }}
              className="h-9 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Buat</span>
            </button>
          </div>
        </div>
        </div>
      )}

      {/* 3. Daftar Promosi — Tabs, Filter & Tabel Standar KOPKARSAI */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] shadow-2xs overflow-hidden">
        <div className="px-4 py-3.5 sm:px-5 border-b border-[#F0EBDC] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap gap-1 bg-[#FAF7EE] p-1 rounded-xl border border-[#EAE4D3] w-fit">
            {(
              [
                { key: 'ALL', label: 'Semua' },
                { key: 'PROMO_TOKO', label: 'Promo Toko' },
                { key: 'PAKET_DISKON', label: 'Paket Diskon' },
              ] as const
            ).map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  setTypeTab(t.key);
                  setPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors ${
                  typeTab === t.key
                    ? 'bg-[#165239] text-white shadow-2xs'
                    : 'text-[#526058] hover:text-[#18221D]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="flex items-center gap-1.5">
              <select
                value={searchBy}
                onChange={(e) => setSearchBy(e.target.value as 'NAME' | 'PRODUCT')}
                className="h-9 px-2.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px] text-[#18221D]"
              >
                <option value="NAME">Nama Promosi</option>
                <option value="PRODUCT">Nama Produk</option>
              </select>
              <div className="relative flex-1 sm:w-52">
                <Search className="w-3.5 h-3.5 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setPage(1);
                  }}
                  placeholder="Cari promosi..."
                  className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px] text-[#18221D] focus:outline-none focus:border-[#165239]"
                />
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value);
                  setPage(1);
                }}
                aria-label="Filter masa promosi"
                className="h-9 px-2.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px] text-[#18221D]"
              />
              {(query || dateFilter) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setDateFilter('');
                    setPage(1);
                  }}
                  className="h-9 px-3 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[11.5px] font-medium text-[#526058] cursor-pointer"
                >
                  Atur ulang
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[12.5px]">
            <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11.5px] text-[#526058]">
              <tr>
                <th className="py-3 px-4 font-medium">Status &amp; Nama Promosi</th>
                <th className="py-3 px-4 font-medium">Tipe Promosi</th>
                <th className="py-3 px-4 font-medium">Produk</th>
                <th className="py-3 px-4 font-medium">Periode</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBDC]">
              {filteredCampaigns.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-[#7A867E]">
                    Belum ada promosi yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredCampaigns
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((cmp) => {
                    const status = getCampaignStatus(cmp);
                    const ids =
                      cmp.type === 'PROMO_TOKO'
                        ? cmp.products.map((p) => p.productId)
                        : cmp.paketProductIds ?? [];
                    const thumbs = ids
                      .map((id) => productMap.get(id))
                      .filter(Boolean)
                      .slice(0, 4);

                    return (
                      <tr key={cmp.id} className="hover:bg-[#FAF8F2]/60 transition-colors">
                        <td className="py-3.5 px-4 space-y-1">
                          <span
                            className={`inline-block px-2 py-0.5 rounded-md text-[10.5px] font-medium ${
                              status === 'SEDANG_BERJALAN'
                                ? 'bg-[#EAF4EE] text-[#15803D]'
                                : status === 'AKAN_DATANG'
                                  ? 'bg-[#DBEAFE] text-[#1D4ED8]'
                                  : 'bg-[#F3EFE2] text-[#7A867E]'
                            }`}
                          >
                            {status === 'SEDANG_BERJALAN'
                              ? 'Sedang Berjalan'
                              : status === 'AKAN_DATANG'
                                ? 'Akan Datang'
                                : status === 'TELAH_BERAKHIR'
                                  ? 'Telah Berakhir'
                                  : 'Nonaktif'}
                          </span>
                          <div className="font-medium text-[#18221D]">{cmp.name}</div>
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-medium ${
                              cmp.type === 'PROMO_TOKO'
                                ? 'bg-[#EAF4EE] text-[#165239]'
                                : 'bg-[#FEF3C7] text-[#B45309]'
                            }`}
                          >
                            {cmp.type === 'PROMO_TOKO' ? 'Promo Toko' : 'Paket Diskon'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {thumbs.length === 0 ? (
                            <span className="text-[#7A867E] text-[12px]">
                              Belum ada produk
                            </span>
                          ) : (
                            <div className="flex items-center gap-1.5">
                              {thumbs.map((p) => (
                                <img
                                  key={p!.id}
                                  src={
                                    p!.image ||
                                    'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=100'
                                  }
                                  alt={p!.name}
                                  title={p!.name}
                                  className="w-8 h-8 rounded-lg object-cover border border-[#EAE4D3]"
                                />
                              ))}
                              {ids.length > 4 && (
                                <span className="text-[11px] text-[#7A867E]">
                                  +{ids.length - 4}
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-[12px] text-[#526058] tabular-nums whitespace-nowrap">
                          <div>{formatDateTimeLabel(cmp.startAt)}</div>
                          <div className="text-[#7A867E]">
                            {formatDateTimeLabel(cmp.endAt)}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCampaign(cmp);
                                setScreen(
                                  cmp.type === 'PROMO_TOKO' ? 'FORM_TOKO' : 'FORM_PAKET'
                                );
                              }}
                              className="px-2.5 py-1 rounded-lg border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[11px] font-medium text-[#18221D] inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Eye className="w-3 h-3 text-[#165239]" />
                              <span>Rincian</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
        </div>

        <TablePagination
          totalItems={filteredCampaigns.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="promosi"
        />
      </div>
    </div>
  );
};
