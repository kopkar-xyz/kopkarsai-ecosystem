import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Download,
  FileSpreadsheet,
  Layers,
  Package,
  Plus,
  Search,
  SlidersHorizontal,
  Store,
  TrendingUp,
  Users,
} from 'lucide-react';
import { useRouter } from '../app/router';
import { useKopkarRole } from '../app/auth/RoleContext';
import { ProductType, type CatalogProductStatus, type ProductItem } from '../components/ui/ProductCard';
import { ProductCatalogRowCard } from '../features/products/components/ProductCatalogRowCard';
import { ProductCatalogPreviewCard } from '../features/products/components/ProductCatalogPreviewCard';
import {
  SupplierDirectoryGrid,
  buildSupplierSummaries,
} from '../features/products/components/SupplierDirectoryGrid';
import { FilterCountPill } from '../components/ui/FilterCountPill';
import { CATALOG_PRODUCTS } from '../features/products/data/catalogProductsData';
import {
  loadCustomCatalogProducts,
  loadProductInactivityMap,
  loadProductSanctionBlockMap,
  loadProductStatusMap,
  saveCustomCatalogProduct,
} from '../features/products/data/productStatusStore';
import { ProductBundlingModal } from '../features/products/components/ProductBundlingModal';
import { ProductBulkImportModal } from '../features/products/components/ProductBulkImportModal';
import { StoProductFormModal } from '../features/sto/components/StoProductFormModal';
import { loadStoItems, saveStoItems } from '../features/sto/data/stoData';
import { useProductStore } from '../features/product-submission/context/ProductStoreContext';
import { exportToExcel } from '../lib/exportExcel';
import { formatCurrencyIDR } from '../lib/utils';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';

const CATEGORIES: ('Semua' | ProductType)[] = [
  'Semua',
  'Makanan Basah',
  'Makanan Ringan',
  'Minuman',
  'Sembako',
];

export const ProductsView: React.FC = () => {
  const { navigate } = useRouter();
  const { currentUser } = useKopkarRole();
  const { setSelectedRevisionData, setSelectedProductId } = useProductStore();

  const [activeTab, setActiveTab] = useState<'AKTIF' | 'KURASI' | 'NONAKTIF' | 'ALL'>('AKTIF');
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ProductType>('Semua');
  const [selectedSupplier, setSelectedSupplier] = useState<string>('ALL');
  const [unitFilter, setUnitFilter] = useState<'ALL' | 'SAI-B' | 'SAI-T'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewProductId, setPreviewProductId] = useState<string>('');
  const [isBundleOpen, setIsBundleOpen] = useState(false);
  const [isBulkImportOpen, setIsBulkImportOpen] = useState(false);
  const [isAddStoreProductOpen, setIsAddStoreProductOpen] = useState(false);
  const [customProducts, setCustomProducts] = useState<ProductItem[]>(loadCustomCatalogProducts);
  const [statusMap] = useState<Record<string, CatalogProductStatus>>(loadProductStatusMap);
  const [inactivityMap] = useState<Record<string, number>>(loadProductInactivityMap);
  const [sanctionBlockMap] = useState(loadProductSanctionBlockMap);

  const isAdmin = currentUser.role === 'ADMIN_TOKO';
  const isSupplier = currentUser.role === 'SUPPLIER';
  const isHeadReadOnly = currentUser.role === 'KEPALA_KOPERASI';
  const supplierOwnerName = currentUser.supplierBusinessName ?? currentUser.name;

  const [viewMode, setViewMode] = useState<'SUPPLIERS' | 'PRODUCTS'>(() =>
    isSupplier ? 'PRODUCTS' : 'SUPPLIERS'
  );

  useEffect(() => {
    setViewMode(isSupplier ? 'PRODUCTS' : 'SUPPLIERS');
    setSelectedSupplier('ALL');
  }, [isSupplier]);

  const allProducts = [...customProducts, ...CATALOG_PRODUCTS].map((p) => ({
    ...p,
    productStatus: statusMap[p.id] ?? p.productStatus ?? (p.isActive === false ? 'KURASI' : 'AKTIF'),
  }));

  const scopedProducts = isSupplier
    ? allProducts.filter((p) => p.supplier === supplierOwnerName)
    : allProducts;

  const supplierOptions = useMemo(() => {
    const counts = new Map<string, number>();
    scopedProducts.forEach((p) => {
      const sup = p.supplier || 'Toko Fisik KOPKARSAI';
      counts.set(sup, (counts.get(sup) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => a[0].localeCompare(b[0]));
  }, [scopedProducts]);

  const activeSupplierName = isSupplier
    ? supplierOwnerName
    : viewMode === 'PRODUCTS' && selectedSupplier !== 'ALL'
      ? selectedSupplier
      : null;

  const stoItems = useMemo(() => loadStoItems(), []);
  const scopedStoItems = activeSupplierName
    ? stoItems.filter(
        (s) =>
          s.supplierName === activeSupplierName ||
          (activeSupplierName === 'Produksi Sendiri' && s.supplierName.toLowerCase().includes('toko'))
      )
    : stoItems;
  const totalStoUnits =
    scopedStoItems.length > 0
      ? scopedStoItems.reduce((sum, s) => sum + s.qtyIncoming, 0)
      : activeSupplierName
        ? scopedProducts
            .filter((p) => (p.supplier || 'Toko Fisik KOPKARSAI') === activeSupplierName)
            .reduce((sum, p) => sum + p.stock, 0)
        : 0;
  const totalStoHppValue = scopedStoItems.reduce((sum, s) => sum + s.qtyIncoming * s.hpp, 0);
  const avgMarginPct = useMemo(() => {
    if (scopedStoItems.length === 0) return 20;
    const margins = scopedStoItems
      .filter((s) => s.sellingPrice > 0)
      .map((s) => ((s.sellingPrice - s.hpp) / s.sellingPrice) * 100);
    if (margins.length === 0) return 20;
    return Math.round(margins.reduce((a, b) => a + b, 0) / margins.length);
  }, [scopedStoItems]);

  const getStatus = (p: ProductItem): CatalogProductStatus =>
    p.productStatus ?? (p.isActive === false ? 'KURASI' : 'AKTIF');

  const supplierScopedProducts =
    !isSupplier && selectedSupplier !== 'ALL'
      ? scopedProducts.filter((p) => (p.supplier || 'Toko Fisik KOPKARSAI') === selectedSupplier)
      : scopedProducts;

  const activeCount = supplierScopedProducts.filter((p) => getStatus(p) === 'AKTIF').length;
  const curationCount = supplierScopedProducts.filter((p) => getStatus(p) === 'KURASI').length;
  const inactiveCount = supplierScopedProducts.filter((p) => getStatus(p) === 'NONAKTIF').length;
  const poCountForContext = supplierScopedProducts.filter((p) => p.productType === 'Makanan Basah').length;
  const unitsForContext = Array.from(new Set(supplierScopedProducts.map((p) => p.unit))).sort().join(' & ') || 'SAI-B & SAI-T';

  const filteredProducts = supplierScopedProducts.filter((prod) => {
    const status = getStatus(prod);
    const sup = prod.supplier || 'Toko Fisik KOPKARSAI';
    const matchTab = activeTab === 'ALL' ? true : status === activeTab;
    const matchCategory = selectedCategory === 'Semua' || prod.productType === selectedCategory;
    const matchUnit = unitFilter === 'ALL' || prod.unit === unitFilter;
    const matchSearch =
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      sup.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.unit.toLowerCase().includes(searchQuery.toLowerCase());
    return matchTab && matchCategory && matchUnit && matchSearch;
  });

  const supplierSummaries = useMemo(
    () => buildSupplierSummaries(scopedProducts, stoItems, getStatus),
    [scopedProducts, stoItems, statusMap]
  );

  const filteredSuppliers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return supplierSummaries.filter((sup) => {
      if (unitFilter !== 'ALL' && !sup.units.includes(unitFilter)) return false;
      if (!q) return true;
      return `${sup.supplierName} ${sup.categories.join(' ')} ${sup.units.join(' ')}`
        .toLowerCase()
        .includes(q);
    });
  }, [supplierSummaries, unitFilter, searchQuery]);

  const tabs: Array<{ key: typeof activeTab; label: string; count: number }> = [
    { key: 'AKTIF', label: 'Aktif', count: activeCount },
    { key: 'KURASI', label: 'Kurasi', count: curationCount },
    { key: 'NONAKTIF', label: 'Nonaktif', count: inactiveCount },
    { key: 'ALL', label: 'Semua', count: supplierScopedProducts.length },
  ];

  const handleExportProducts = () => {
    exportToExcel(
      'katalog_produk_kopkar',
      'Produk Koperasi',
      [
        { header: 'Nama Produk', value: (p) => p.name },
        { header: 'Kategori', value: (p) => p.productType },
        { header: 'Unit', value: (p) => p.unit },
        { header: 'Mitra / Sumber', value: (p) => p.supplier || 'Toko Fisik KOPKARSAI' },
        { header: 'Harga Jual (Rp)', value: (p) => p.price },
        { header: 'Status', value: (p) => getStatus(p) },
      ],
      filteredProducts
    );
  };

  const isStoreOwnedView =
    selectedSupplier === 'Produksi Sendiri' ||
    selectedSupplier.toLowerCase().includes('toko');

  const externalSupplierCount = supplierOptions.filter(
    ([s]) => s !== 'Produksi Sendiri' && !s.toLowerCase().includes('toko')
  ).length;
  const hasStoreOwned = supplierOptions.some(
    ([s]) => s === 'Produksi Sendiri' || s.toLowerCase().includes('toko')
  );

  return (
    <div className="space-y-4 animate-fadeIn select-none">
      {!isSupplier && viewMode === 'PRODUCTS' && (
        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => {
              setViewMode('SUPPLIERS');
              setSelectedSupplier('ALL');
              setSearchQuery('');
            }}
            className="flex items-center gap-1.5 text-xs font-sans font-medium text-[#14261E] hover:text-[#1F5C45] transition-colors cursor-pointer"
          >
            <ArrowLeft size={14} />
            <span>Kembali ke Katalog &amp; Mitra</span>
          </button>
        </div>
      )}

      {/* KPI Summary Cards: 4 Kartu Khusus Supplier Saat Di Dalam Mitra, 3 Kartu Global Saat Di Daftar Mitra */}
      {activeSupplierName ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">
                {isSupplier ? 'Portofolio SKU Saya' : 'Portofolio SKU Mitra'}
              </div>
              <div className="text-[22px] sm:text-[26px] font-normal text-[#18221D] leading-tight mt-1 tabular-nums">
                {supplierScopedProducts.length} SKU
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] font-normal text-[#15803D] mt-1 truncate">
                {activeCount} aktif · {curationCount} kurasi · {inactiveCount} nonaktif
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">
                Produk PO H-1
              </div>
              <div className="text-[22px] sm:text-[26px] font-normal text-[#B45309] leading-tight mt-1 tabular-nums">
                {poCountForContext} SKU
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] font-normal text-[#7A867E] mt-1 truncate">
                Katering &amp; makanan basah
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
              <Package className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">
                Total Stok Mitra
              </div>
              <div className="flex items-baseline gap-1 mt-1 leading-tight">
                <span className="text-[22px] sm:text-[26px] font-normal text-[#165239] tabular-nums">
                  {totalStoUnits}
                </span>
                <span className="text-[12px] sm:text-[13px] font-normal text-[#7A867E]">unit</span>
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] font-normal text-[#7A867E] mt-1 truncate">
                Gerai {unitsForContext}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">
                {isSupplier ? 'Estimasi Nilai Stok (HPP)' : 'Margin & Nilai HPP'}
              </div>
              <div className="text-[22px] sm:text-[26px] font-normal text-[#18221D] leading-tight mt-1 tabular-nums truncate">
                {isSupplier ? formatCurrencyIDR(totalStoHppValue) : `${avgMarginPct}%`}
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] font-normal text-[#B45309] mt-1 truncate">
                {isSupplier
                  ? `Stok aktif ${activeSupplierName}`
                  : `Nilai HPP ${formatCurrencyIDR(totalStoHppValue)}`}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">
                Katalog &amp; Mitra Supplier
              </div>
              <div className="text-[22px] sm:text-[26px] font-normal text-[#18221D] leading-tight mt-1 tabular-nums">
                {externalSupplierCount} Mitra · {scopedProducts.length} SKU
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] font-normal text-[#15803D] mt-1">
                {activeCount} aktif etalase · {curationCount} antrean kurasi{hasStoreOwned ? ' · + Produk Toko' : ''}
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">
                Total Stok Lintas Mitra
              </div>
              <div className="flex items-baseline gap-1 mt-1 leading-tight">
                <span className="text-[22px] sm:text-[26px] font-normal text-[#165239] tabular-nums">
                  {totalStoUnits}
                </span>
                <span className="text-[12px] sm:text-[13px] font-normal text-[#7A867E]">unit</span>
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] font-normal text-[#7A867E] mt-1">
                Gabungan seluruh gerai SAI-B &amp; SAI-T
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
              <Store className="w-5 h-5" />
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 flex items-center justify-between gap-3 shadow-2xs">
            <div className="min-w-0">
              <div className="text-[11px] sm:text-[12px] font-normal text-[#526058]">
                Rata-rata Margin Koperasi
              </div>
              <div className="text-[22px] sm:text-[26px] font-normal text-[#18221D] leading-tight mt-1 tabular-nums truncate">
                {avgMarginPct}%
              </div>
              <div className="text-[10.5px] sm:text-[11.5px] font-normal text-[#B45309] mt-1">
                Selisih harga etalase terhadap HPP mitra
              </div>
            </div>
            <div className="w-10 h-10 rounded-xl bg-[#FEF3C7] text-[#B45309] flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
        </div>
      )}

      {/* Header + Filter & Search Card */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 space-y-3.5 shadow-2xs">
        {/* Baris 1: Judul, Badge Role, & Tombol Aksi */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[16px] sm:text-[17.5px] font-medium text-[#18221D]">
                {isSupplier
                  ? `Katalog Produk Saya — ${supplierOwnerName}`
                  : viewMode === 'PRODUCTS' && selectedSupplier !== 'ALL'
                    ? isStoreOwnedView
                      ? `Produk Toko KOPKARSAI — ${selectedSupplier}`
                      : `Produk Mitra — ${selectedSupplier}`
                    : 'Manajemen Katalog Toko & Mitra'}
              </h2>
            </div>
            <p className="text-[12px] font-normal text-[#7A867E] mt-0.5">
              {isAdmin
                ? viewMode === 'SUPPLIERS'
                  ? `Menampilkan ${hasStoreOwned ? 'produk toko sendiri dan ' : ''}${externalSupplierCount} mitra supplier · Klik kartu untuk mengelola daftar produk, harga, dan diskonnya.`
                  : `Menampilkan produk ${selectedSupplier === 'ALL' ? 'seluruh katalog' : selectedSupplier} · Klik Pratinjau atau Kelola untuk mengatur produk.`
                : isSupplier
                  ? `Kelola portofolio produk milik ${supplierOwnerName}, pantau antrean kurasi, atau ajukan produk baru.`
                  : viewMode === 'SUPPLIERS'
                    ? `Menampilkan ${hasStoreOwned ? 'produk toko sendiri dan ' : ''}${externalSupplierCount} mitra supplier · Klik kartu untuk memantau daftar produknya.`
                    : `Memantau produk ${selectedSupplier === 'ALL' ? 'seluruh katalog' : selectedSupplier} lintas gerai.`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {(isAdmin || isHeadReadOnly) && (
              <button
                type="button"
                onClick={handleExportProducts}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[#18221D] font-medium text-[12px] cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5 text-[#165239]" />
                <span>Export Excel</span>
              </button>
            )}

            {isAdmin && (
              <>
                {viewMode === 'PRODUCTS' && isStoreOwnedView && (
                  <>
                    <button
                      type="button"
                      onClick={() => setIsAddStoreProductOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#F0EBDC] text-[#18221D] font-medium text-[12px] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <Plus className="w-3.5 h-3.5 text-[#165239]" />
                      <span>Tambah Produk Toko</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setIsBulkImportOpen(true)}
                      className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[#18221D] font-medium text-[12px] transition-colors cursor-pointer whitespace-nowrap"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#165239]" />
                      <span>Import Produk</span>
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setIsBundleOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#165239]/30 bg-[#EAF4EE] hover:bg-[#D4E7DA] text-[#165239] font-medium text-[12px] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Layers className="w-3.5 h-3.5" />
                  <span>{viewMode === 'SUPPLIERS' ? 'Paket Bundling' : 'Promo & Bundling'}</span>
                </button>
              </>
            )}

            {isSupplier && (
              <button
                type="button"
                onClick={() => {
                  setSelectedRevisionData(null);
                  navigate('/products/new');
                }}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white font-medium text-[12px] transition-colors cursor-pointer whitespace-nowrap"
              >
                <span>Ajukan Produk Baru</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Baris 2: Tab Status + Filter Mitra + Filter Unit + Pencarian */}
        {viewMode === 'SUPPLIERS' && !isSupplier ? (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2 flex-1">
              <div className="relative flex-1 sm:max-w-sm">
                <Search className="w-4 h-4 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama mitra supplier atau kategori..."
                  className="w-full h-9 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl pl-9 pr-3 text-[12.5px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
                />
              </div>

              <div className="inline-flex items-center p-0.5 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3]">
                {(['ALL', 'SAI-B', 'SAI-T'] as const).map((u) => (
                  <button
                    key={u}
                    type="button"
                    onClick={() => setUnitFilter(u)}
                    className={`px-3 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                      unitFilter === u ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
                    }`}
                  >
                    {u === 'ALL' ? 'Semua' : u}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 text-[12px] text-[#7A867E] tabular-nums">
              <span>{filteredSuppliers.length} mitra ditampilkan</span>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
              <div className="inline-flex flex-wrap items-center bg-[#FAF7EE] p-1 rounded-xl border border-[#EAE4D3] w-full sm:w-auto gap-0.5">
                {tabs.map((tab) => {
                  const isSelected = activeTab === tab.key;
                  return (
                    <button
                      key={tab.key}
                      type="button"
                      onClick={() => setActiveTab(tab.key)}
                      className={`flex-1 sm:flex-initial px-3 py-1.5 rounded-lg text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap inline-flex items-center justify-center ${
                        isSelected
                          ? tab.key === 'KURASI'
                            ? 'bg-[#B45309] text-white shadow-xs'
                            : 'bg-[#165239] text-white shadow-xs'
                          : 'text-[#526058] hover:text-[#18221D]'
                      }`}
                    >
                      <span>{tab.label}</span>
                      <FilterCountPill count={tab.count} active={isSelected} />
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
                <div className="inline-flex items-center p-0.5 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3]">
                  {(['ALL', 'SAI-B', 'SAI-T'] as const).map((u) => (
                    <button
                      key={u}
                      type="button"
                      onClick={() => setUnitFilter(u)}
                      className={`px-3 py-1 rounded-lg text-[11.5px] font-medium cursor-pointer transition-colors ${
                        unitFilter === u ? 'bg-[#165239] text-white shadow-2xs' : 'text-[#526058] hover:text-[#18221D]'
                      }`}
                    >
                      {u === 'ALL' ? 'Semua' : u}
                    </button>
                  ))}
                </div>

                <div className="relative flex-1 sm:w-56">
                  <Search className="w-4 h-4 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={isSupplier ? 'Cari produk saya...' : 'Cari produk, mitra, atau unit...'}
                    className="w-full h-9 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl pl-9 pr-3 text-[12.5px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
                  />
                </div>
              </div>
            </div>

            {/* Baris 3: Filter Kategori + Jumlah & Pintasan ke Stok & STO */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-[#F0EBDC]">
              <div className="flex flex-wrap items-center gap-1.5">
                {CATEGORIES.map((cat) => {
                  const isActive = selectedCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-[12px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#165239] text-white shadow-2xs'
                          : 'bg-[#FAF8F2] border border-[#EAE4D3] text-[#526058] hover:text-[#18221D]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center gap-3 text-[12px] text-[#7A867E] tabular-nums">
                <span>Menampilkan {filteredProducts.length} produk</span>
                <button
                  type="button"
                  onClick={() => navigate('/sto')}
                  className="inline-flex items-center gap-1 font-medium text-[#165239] hover:underline cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span>Atur Stok di Stok &amp; STO</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {viewMode === 'SUPPLIERS' && !isSupplier ? (
        <SupplierDirectoryGrid
          suppliers={filteredSuppliers}
          isAdmin={isAdmin}
          onAddStoreProduct={() => setIsAddStoreProductOpen(true)}
          onBulkImport={() => setIsBulkImportOpen(true)}
          onSelectSupplier={(supName) => {
            setSelectedSupplier(supName);
            setActiveTab('ALL');
            setSearchQuery('');
            setViewMode('PRODUCTS');
          }}
        />
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-12 text-center text-[13.5px] text-[#7A867E]">
          Produk tidak ditemukan pada kategori atau status ini.
        </div>
      ) : (
        (() => {
          const activePreview =
            filteredProducts.find((p) => p.id === previewProductId) ?? filteredProducts[0] ?? null;
          const findStoFor = (prod: ProductItem) =>
            stoItems.find(
              (s) =>
                s.productId === prod.id ||
                s.productName.toLowerCase() === prod.name.toLowerCase()
            );
          const previewSto = activePreview ? findStoFor(activePreview) : undefined;
          const previewHpp = previewSto?.hpp ?? (activePreview ? Math.round(activePreview.price * 0.8) : 0);
          const previewIngredients = previewSto?.ingredients ?? [
            'Bahan Baku Segar',
            'Kemasan Higienis',
            'Tanpa Pengawet',
          ];

          return (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
              <div className="xl:col-span-8 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {filteredProducts.map((prod) => {
                  const stoMatch = findStoFor(prod);
                  const hpp = stoMatch?.hpp ?? Math.round(prod.price * 0.8);
                  const marginPct =
                    prod.price > 0 ? Math.round(((prod.price - hpp) / prod.price) * 100) : 0;
                  const stoQty = stoMatch?.qtyIncoming ?? prod.stock;
                  return (
                    <ProductCatalogRowCard
                      key={prod.id}
                      product={prod}
                      stoQty={stoQty}
                      marginPct={marginPct}
                      status={getStatus(prod)}
                      inactivityDays={inactivityMap[prod.id] ?? 0}
                      sanctionBlock={sanctionBlockMap[prod.id]}
                      isSelected={activePreview?.id === prod.id}
                      canManage={isAdmin}
                      onSelectPreview={() => setPreviewProductId(prod.id)}
                      onOpenDetail={() => {
                        setSelectedProductId(prod.id);
                        navigate('/products/detail');
                      }}
                    />
                  );
                })}
              </div>

              <div className="xl:col-span-4">
                <ProductCatalogPreviewCard
                  product={activePreview}
                  hpp={previewHpp}
                  status={activePreview ? getStatus(activePreview) : 'AKTIF'}
                  ingredients={previewIngredients}
                  canManage={isAdmin}
                  onOpenDetail={() => {
                    if (!activePreview) return;
                    setSelectedProductId(activePreview.id);
                    navigate('/products/detail');
                  }}
                  onOpenSto={() => navigate('/sto')}
                />
              </div>
            </div>
          );
        })()
      )}

      <ProductBundlingModal
        isOpen={isBundleOpen}
        onClose={() => setIsBundleOpen(false)}
        products={allProducts}
        actorName={currentUser.name}
        actorRole={currentUser.roleLabel}
      />
      <ProductBulkImportModal
        isOpen={isBulkImportOpen}
        onClose={() => setIsBulkImportOpen(false)}
        onImportProducts={(imported) => {
          const newSto = imported.map((x) => x.sto);
          saveStoItems([...newSto, ...loadStoItems()]);
          imported.forEach(({ sto, status }) => {
            saveCustomCatalogProduct({
              id: sto.productId,
              name: sto.productName,
              category: sto.productType,
              productType: sto.productType,
              unit: sto.unit,
              price: sto.sellingPrice,
              stock: 0,
              supplier: sto.supplierName,
              productStatus: status,
              isActive: status === 'AKTIF',
            });
          });
          setCustomProducts(loadCustomCatalogProducts());
          logAdminChange({
            scope: 'products',
            actorName: currentUser.name,
            actorRole: currentUser.roleLabel,
            action: 'Import Massal Produk',
            target: `${imported.length} produk`,
            detail: 'Produk ditambahkan ke katalog & STO (stok awal 0)',
          });
        }}
      />
      <StoProductFormModal
        isOpen={isAddStoreProductOpen}
        hideStockAllocation
        onClose={() => setIsAddStoreProductOpen(false)}
        onAddProduct={(item, status = 'AKTIF') => {
          const newProd: ProductItem = {
            id: item.productId,
            name: item.productName,
            category: item.productType,
            productType: item.productType,
            unit: item.unit,
            price: item.sellingPrice,
            originalPrice: item.originalPrice,
            stock: 0,
            supplier: item.supplierName,
            productStatus: status,
            isActive: status === 'AKTIF',
            image: item.image,
          };
          saveCustomCatalogProduct(newProd);
          setCustomProducts(loadCustomCatalogProducts());
          saveStoItems([item, ...loadStoItems()]);
          logAdminChange({
            scope: 'products',
            actorName: currentUser.name,
            actorRole: currentUser.roleLabel,
            action: 'Tambah Produk Toko',
            target: item.productName,
            detail: `SKU ${item.sku} · Status ${status} · Harga ${item.sellingPrice}`,
          });
        }}
      />

      <PageChangeLogCard scope="products" />
    </div>
  );
};
