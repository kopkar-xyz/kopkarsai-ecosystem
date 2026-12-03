import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, FlaskConical, History } from 'lucide-react';
import { useKopkarRole } from '../app/auth/RoleContext';
import { useRouter } from '../app/router';
import { SampleCycleHeader } from '../features/supplier-hub/components/SampleCycleHeader';
import {
  SampleQueueList,
  type SampleQueueFilter,
} from '../features/supplier-hub/components/SampleQueueList';
import {
  SampleInspectionCard,
  type ChecklistKey,
} from '../features/supplier-hub/components/SampleInspectionCard';
import { RevisionProductList } from '../features/supplier-hub/components/RevisionProductList';
import { RevisionTimelineCard } from '../features/supplier-hub/components/RevisionTimelineCard';
import { INITIAL_SAMPLES } from '../features/supplier-hub/data/supplierMockData';
import {
  INITIAL_UNIFIED_REVISION_LOGS,
  type LogFilterType,
  type UnifiedLogItem,
} from '../features/supplier-hub/data/revisionLogData';
import { INITIAL_FORM_DATA } from '../features/product-submission/hooks/useProductSubmission';
import { useProductStore } from '../features/product-submission/context/ProductStoreContext';
import type { SampleTest } from '../types/kopkarSupplier';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { ConfirmActionModal } from '../components/ui/ConfirmActionModal';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';
import { exportToExcel } from '../lib/exportExcel';

type SubTabType = 'samples' | 'revisions';

export const SampleTestingScheduleView: React.FC = () => {
  const { navigate } = useRouter();
  const { currentUser } = useKopkarRole();
  const isReadOnly = currentUser.role !== 'ADMIN_TOKO';
  const { products, setSelectedProductId, setSelectedRevisionData } = useProductStore();

  const [activeTab, setActiveTab] = useState<SubTabType>('samples');
  const [samples, setSamples] = useState<SampleTest[]>(INITIAL_SAMPLES);
  const [filter, setFilter] = useState<SampleQueueFilter>('Semua');
  const [selectedId, setSelectedId] = useState<string>(INITIAL_SAMPLES[0]?.id ?? '');
  const [pendingDecision, setPendingDecision] = useState<'OK' | 'N-OK' | null>(null);

  // State untuk tab Log Siklus Revisi
  const [revisionItems, setRevisionItems] = useState<UnifiedLogItem[]>(INITIAL_UNIFIED_REVISION_LOGS);
  const [revFilter, setRevFilter] = useState<LogFilterType>('Semua');
  const [revSearch, setRevSearch] = useState('');
  const [drawerKey, setDrawerKey] = useState<string | null>(null);

  const filtered = useMemo(() => {
    return samples.filter((s) => {
      if (filter === 'Semua') return true;
      if (filter === 'Uji') return s.status === 'Menunggu Uji';
      if (filter === 'Lulus') return s.status === 'OK';
      return s.status === 'N-OK';
    });
  }, [samples, filter]);

  const activeSample = samples.find((s) => s.id === selectedId) ?? filtered[0] ?? samples[0];
  const [noteInput, setNoteInput] = useState<string>(activeSample?.inspectorNote ?? '');

  const handleSelectSample = (sample: SampleTest) => {
    setSelectedId(sample.id);
    setNoteInput(sample.inspectorNote ?? '');
  };

  const handleChecklistChange = (key: ChecklistKey, value: boolean) => {
    if (!activeSample || isReadOnly) return;
    setSamples((prev) =>
      prev.map((s) =>
        s.id === activeSample.id
          ? {
              ...s,
              checklist: {
                ...s.checklist,
                [key]: value,
              },
            }
          : s
      )
    );
  };

  const handleEvaluateSample = (decision: 'OK' | 'N-OK') => {
    if (!activeSample || isReadOnly) return;
    const note =
      noteInput.trim() ||
      (decision === 'OK'
        ? 'OK — Memenuhi standar mutu & margin KOPKARSAI.'
        : 'N-OK — Perlu revisi kemasan, porsi, atau struktur harga.');
    setSamples((prev) =>
      prev.map((s) =>
        s.id === activeSample.id
          ? {
              ...s,
              status: decision,
              stageBadge: decision === 'OK' ? 'APPROVED' : 'REVISION_REQUIRED',
              inspectorNote: note,
            }
          : s
      )
    );
    logAdminChange({
      scope: 'samples',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: `Update Status Sampel Fisik`,
      target: activeSample.productName,
      detail: `${activeSample.productName} dinyatakan ${decision}. ${note}`,
    });
  };

  const handleExportSamplesExcel = () => {
    exportToExcel(
      'antrean_uji_sampel_fisik_kopkar',
      'Uji Sampel Fisik',
      [
        { header: 'Kode Batch', value: (s) => s.batchCode },
        { header: 'Nama Produk', value: (s) => s.productName },
        { header: 'Mitra Supplier', value: (s) => s.supplier },
        { header: 'Kategori', value: (s) => s.category },
        { header: 'Drop Fisik', value: (s) => s.dropDateLabel ?? s.submittedDate },
        { header: 'Uji Rasa', value: (s) => s.testDateLabel ?? 'Kamis, 26 Nov' },
        { header: 'Pengumuman', value: (s) => s.announcementDateLabel ?? 'Jumat, 27 Nov' },
        { header: 'Rasa & Aroma', value: (s) => (s.checklist.rasa ? 'OK' : 'N-OK') },
        { header: 'Kebersihan Kemasan', value: (s) => (s.checklist.kemasan ? 'OK' : 'N-OK') },
        { header: 'Ketahanan Suhu', value: (s) => (s.checklist.suhu ? 'OK' : 'N-OK') },
        { header: 'Akurasi Porsi', value: (s) => (s.checklist.porsi ? 'OK' : 'N-OK') },
        { header: 'Margin (%)', value: (s) => s.financialMarginPct ?? 20 },
        { header: 'Hasil Uji', value: (s) => s.status },
        { header: 'Catatan Tim Kurasi', value: (s) => s.inspectorNote ?? '-' },
      ],
      filtered
    );
  };

  // Hitungan KPI atas
  const queueCount = samples.filter((s) => s.status === 'Menunggu Uji').length;
  const revisionNeedCount =
    samples.filter((s) => s.status === 'N-OK').length ||
    revisionItems.filter((i) => i.filterBucket === 'Perlu Revisi').length;
  const activeCatalogCount = products.filter((p) => p.isActive).length;

  // Data tab Log Siklus Revisi
  const revCounts = useMemo(
    () => ({
      all: revisionItems.length,
      revisi: revisionItems.filter((i) => i.filterBucket === 'Perlu Revisi').length,
      uji: revisionItems.filter((i) => i.filterBucket === 'Menunggu Uji').length,
      selesai: revisionItems.filter((i) => i.filterBucket === 'Selesai').length,
    }),
    [revisionItems]
  );

  const filteredRevisionItems = useMemo(() => {
    const q = revSearch.trim().toLowerCase();
    return revisionItems.filter((item) => {
      const matchFilter = revFilter === 'Semua' ? true : item.filterBucket === revFilter;
      const matchSearch =
        !q ||
        item.productName.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [revisionItems, revFilter, revSearch]);

  const activeDrawerItem = drawerKey
    ? revisionItems.find((i) => i.key === drawerKey) ?? null
    : null;

  const handleAdvanceRevision = (key: string) => {
    if (isReadOnly) return;
    setRevisionItems((prev) =>
      prev.map((item) => {
        if (item.key !== key || !item.revisionStatus) return item;
        const nextStatus =
          item.revisionStatus === 'Dalam Perbaikan' ? 'Siap Uji Ulang' : 'Selesai';
        return {
          ...item,
          revisionStatus: nextStatus,
          statusBadge: nextStatus,
          filterBucket: nextStatus === 'Selesai' ? 'Selesai' : 'Menunggu Uji',
          entries: item.entries.map((entry, idx) =>
            idx === 0 ? { ...entry, statusLabel: nextStatus } : entry
          ),
        };
      })
    );
  };

  const handleOpenRevisionForm = (item: UnifiedLogItem) => {
    setSelectedRevisionData({
      ...INITIAL_FORM_DATA,
      id: item.detailProductId,
      name: item.productName,
      costPrice: item.hppPrice ?? INITIAL_FORM_DATA.costPrice,
      sellingPrice: item.sellingPrice ?? INITIAL_FORM_DATA.sellingPrice,
      qtyKirim: item.qtyPerBatch ?? INITIAL_FORM_DATA.qtyKirim,
      ingredients: item.ingredients ?? INITIAL_FORM_DATA.ingredients,
      additionalNotes: item.specialNotes ?? '',
      imagePreviewUrl: item.image ?? '',
    });
    navigate('/products/new');
  };

  const handleSelectProduct = (detailProductId: string) => {
    setSelectedProductId(detailProductId);
    navigate('/products/detail');
  };

  return (
    <div className="space-y-5 animate-fadeIn select-none">
      {/* 1. 3 Kartu KPI Ringkasan */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 sm:gap-4">
        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Antrean Uji Fisik</div>
            <div className="text-[20px] sm:text-[26px] font-normal text-[#B45309] tabular-nums leading-tight mt-1">
              {queueCount}
            </div>
            <div className="hidden sm:block text-[11.5px] font-normal text-[#7A867E] mt-1">Sampel menunggu evaluasi</div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#FEF3C7]/75 text-[#B45309] flex items-center justify-center shrink-0">
            <FlaskConical className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Perlu Revisi Mitra</div>
            <div className="text-[20px] sm:text-[26px] font-normal text-[#B91C1C] tabular-nums leading-tight mt-1">
              {revisionNeedCount}
            </div>
            <div className="hidden sm:block text-[11.5px] font-normal text-[#7A867E] mt-1">Menunggu pembaruan batch</div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shrink-0">
            <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="col-span-2 md:col-span-1 bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Aktif di Etalase</div>
            <div className="text-[20px] sm:text-[26px] font-normal text-[#165239] tabular-nums leading-tight mt-1">
              {activeCatalogCount}
            </div>
            <div className="hidden sm:block text-[11.5px] font-normal text-[#15803D] mt-1">
              Lolos uji kelayakan &amp; aktif di etalase
            </div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* 2. Sub-Tab Navigasi + Siklus Kurasi Mingguan (1 Kartu Terpadu) */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3 sm:px-4 space-y-2.5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3]">
            <button
              type="button"
              onClick={() => setActiveTab('samples')}
              className={`px-3.5 py-1.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-medium transition-colors cursor-pointer ${
                activeTab === 'samples'
                  ? 'bg-[#165239] text-white shadow-2xs'
                  : 'text-[#526058] hover:text-[#18221D]'
              }`}
            >
              <FlaskConical className="w-3.5 h-3.5" />
              <span>Uji Sampel Fisik</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-medium tabular-nums ${
                  activeTab === 'samples'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#FEF3C7] text-[#B45309]'
                }`}
              >
                {queueCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('revisions')}
              className={`px-3.5 py-1.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-medium transition-colors cursor-pointer ${
                activeTab === 'revisions'
                  ? 'bg-[#165239] text-white shadow-2xs'
                  : 'text-[#526058] hover:text-[#18221D]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Log Siklus Revisi</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-medium tabular-nums ${
                  activeTab === 'revisions'
                    ? 'bg-white/20 text-white'
                    : 'bg-white border border-[#EAE4D3] text-[#526058]'
                }`}
              >
                {revisionItems.length}
              </span>
            </button>
          </div>

          <span className="hidden sm:inline text-[11.5px] text-[#7A867E] px-1">
            {queueCount} sampel menunggu uji fisik · {revisionItems.length} riwayat siklus
          </span>
        </div>

        {activeTab === 'samples' && <SampleCycleHeader />}
      </div>

      {activeTab === 'samples' ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-6">
              <SampleQueueList
                samples={filtered}
                selectedId={activeSample?.id ?? ''}
                filter={filter}
                onFilterChange={setFilter}
                onExportExcel={handleExportSamplesExcel}
                onSelect={handleSelectSample}
              />
            </div>
            <div className="lg:col-span-6">
              {activeSample && (
                <SampleInspectionCard
                  sample={activeSample}
                  noteInput={noteInput}
                  isReadOnly={isReadOnly}
                  onNoteChange={setNoteInput}
                  onChecklistChange={handleChecklistChange}
                  onEvaluate={(decision) => setPendingDecision(decision)}
                />
              )}
            </div>
          </div>

          <ConfirmActionModal
            isOpen={Boolean(pendingDecision && activeSample)}
            title={
              pendingDecision === 'OK'
                ? 'Sahkan Hasil Uji Sampel: OK?'
                : 'Tetapkan Hasil Uji Sampel: N-OK?'
            }
            description={
              pendingDecision === 'OK'
                ? `Produk ${activeSample?.productName ?? ''} akan berstatus OK (Lolos Uji) dan siap diterbitkan.`
                : `Produk ${activeSample?.productName ?? ''} akan masuk ke Log Siklus Revisi sebagai N-OK.`
            }
            confirmLabel={pendingDecision === 'OK' ? 'Ya, Tetapkan OK' : 'Ya, Tetapkan N-OK'}
            tone={pendingDecision === 'N-OK' ? 'danger' : 'primary'}
            onConfirm={() => {
              if (pendingDecision) handleEvaluateSample(pendingDecision);
              setPendingDecision(null);
            }}
            onCancel={() => setPendingDecision(null)}
          />
        </>
      ) : (
        <>
          <RevisionProductList
            items={filteredRevisionItems}
            counts={revCounts}
            filter={revFilter}
            search={revSearch}
            isReadOnly={isReadOnly}
            onFilterChange={setRevFilter}
            onSearchChange={setRevSearch}
            onOpenDrawer={(item) => setDrawerKey(item.key)}
          />

          <RevisionTimelineCard
            item={activeDrawerItem}
            isReadOnly={isReadOnly}
            onClose={() => setDrawerKey(null)}
            onAdvanceRevision={handleAdvanceRevision}
            onOpenRevisionForm={handleOpenRevisionForm}
            onSelectProduct={handleSelectProduct}
          />
        </>
      )}

      <PageChangeLogCard scope="samples" title="Log Perubahan Admin — Kurasi & Revisi Produk" />
    </div>
  );
};
