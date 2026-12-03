import React, { useMemo, useState } from 'react';
import { AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import { useRouter } from '../app/router';
import { useKopkarRole } from '../app/auth/RoleContext';
import { KpiStatCard } from '../components/ui/KpiStatCard';
import { INITIAL_FORM_DATA } from '../features/product-submission/hooks/useProductSubmission';
import { useProductStore } from '../features/product-submission/context/ProductStoreContext';
import { RevisionProductList } from '../features/supplier-hub/components/RevisionProductList';
import { RevisionTimelineCard } from '../features/supplier-hub/components/RevisionTimelineCard';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import {
  INITIAL_UNIFIED_REVISION_LOGS,
  type LogFilterType,
  type UnifiedLogItem,
} from '../features/supplier-hub/data/revisionLogData';

export const ProductRevisionHistoryView: React.FC = () => {
  const { navigate } = useRouter();
  const { currentUser } = useKopkarRole();
  const isReadOnly = currentUser.role === 'KEPALA_KOPERASI';
  const { setSelectedProductId, setSelectedRevisionData } = useProductStore();

  const [items, setItems] = useState<UnifiedLogItem[]>(INITIAL_UNIFIED_REVISION_LOGS);
  const [selectedSupplier, setSelectedSupplier] = useState<string>('ALL');
  const [filter, setFilter] = useState<LogFilterType>('Semua');
  const [search, setSearch] = useState('');
  const [drawerKey, setDrawerKey] = useState<string | null>(null);

  const supplierGroups = useMemo(() => {
    const map = new Map<
      string,
      { supplier: string; total: number; revisi: number; uji: number; selesai: number }
    >();
    items.forEach((item) => {
      const existing = map.get(item.supplier) ?? {
        supplier: item.supplier,
        total: 0,
        revisi: 0,
        uji: 0,
        selesai: 0,
      };
      existing.total += 1;
      if (item.filterBucket === 'Perlu Revisi') existing.revisi += 1;
      else if (item.filterBucket === 'Menunggu Uji') existing.uji += 1;
      else existing.selesai += 1;
      map.set(item.supplier, existing);
    });
    return Array.from(map.values());
  }, [items]);

  const supplierScopedItems = useMemo(
    () =>
      selectedSupplier === 'ALL'
        ? items
        : items.filter((item) => item.supplier === selectedSupplier),
    [items, selectedSupplier]
  );

  const kpiCounts = useMemo(
    () => ({
      all: items.length,
      revisi: items.filter((i) => i.filterBucket === 'Perlu Revisi').length,
      uji: items.filter((i) => i.filterBucket === 'Menunggu Uji').length,
      selesai: items.filter((i) => i.filterBucket === 'Selesai').length,
    }),
    [items]
  );

  const counts = useMemo(
    () => ({
      all: supplierScopedItems.length,
      revisi: supplierScopedItems.filter((i) => i.filterBucket === 'Perlu Revisi').length,
      uji: supplierScopedItems.filter((i) => i.filterBucket === 'Menunggu Uji').length,
      selesai: supplierScopedItems.filter((i) => i.filterBucket === 'Selesai').length,
    }),
    [supplierScopedItems]
  );

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return supplierScopedItems.filter((item) => {
      const matchFilter = filter === 'Semua' ? true : item.filterBucket === filter;
      const matchSearch =
        !q ||
        item.productName.toLowerCase().includes(q) ||
        item.supplier.toLowerCase().includes(q);
      return matchFilter && matchSearch;
    });
  }, [supplierScopedItems, filter, search]);

  const activeDrawerItem = drawerKey
    ? items.find((i) => i.key === drawerKey) ?? null
    : null;

  const handleAdvanceRevision = (key: string) => {
    const target = items.find((i) => i.key === key);
    setItems((prev) =>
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
    if (target?.revisionStatus) {
      const nextStatus =
        target.revisionStatus === 'Dalam Perbaikan' ? 'Siap Uji Ulang' : 'Selesai';
      logAdminChange({
        scope: 'samples',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Update Siklus Revisi',
        target: target.productName,
        detail: `${target.supplier} · Status revisi diubah ke ${nextStatus}`,
      });
    }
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
      {/* 1. 3 Kartu KPI Ringkasan (Gaya Beranda) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <KpiStatCard
          label="Perlu Revisi"
          value={kpiCounts.revisi}
          unit="produk"
          pill="Menunggu perbaikan mitra"
          pillTone="warning"
          icon={AlertCircle}
        />
        <KpiStatCard
          label="Menunggu Uji Ulang"
          value={kpiCounts.uji}
          unit="produk"
          pill="Antrean kurasi koperasi"
          pillTone="warning"
          icon={Clock}
        />
        <KpiStatCard
          label="Selesai"
          value={kpiCounts.selesai}
          unit="produk"
          pill="Kurasi lolos & revisi tuntas"
          icon={CheckCircle2}
        />
      </div>

      {/* 2. Tabel Riwayat Revisi & Versi Produk (dengan Filter per Supplier) */}
      <RevisionProductList
        items={filteredItems}
        counts={counts}
        filter={filter}
        search={search}
        suppliers={supplierGroups}
        selectedSupplier={selectedSupplier}
        isReadOnly={isReadOnly}
        onFilterChange={setFilter}
        onSearchChange={setSearch}
        onSupplierChange={setSelectedSupplier}
        onOpenDrawer={(item) => setDrawerKey(item.key)}
      />

      {/* 3. Slide-Over Drawer Linimasa Revisi & Kurasi */}
      <RevisionTimelineCard
        item={activeDrawerItem}
        isReadOnly={isReadOnly}
        onClose={() => setDrawerKey(null)}
        onAdvanceRevision={handleAdvanceRevision}
        onOpenRevisionForm={handleOpenRevisionForm}
        onSelectProduct={handleSelectProduct}
      />

      <PageChangeLogCard
        scope="samples"
        title="Log Perubahan Admin — Siklus Revisi Produk"
      />
    </div>
  );
};
