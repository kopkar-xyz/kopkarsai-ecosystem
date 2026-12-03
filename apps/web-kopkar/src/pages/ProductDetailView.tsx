import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ClipboardList,
  Edit3,
  Info,
  Package,
  SlidersHorizontal,
  Star,
  Store,
} from 'lucide-react';
import { useRouter } from '../app/router';
import { useKopkarRole } from '../app/auth/RoleContext';
import { useProductStore } from '../features/product-submission/context/ProductStoreContext';
import type { CatalogProductStatus } from '../components/ui/ProductCard';
import { CATALOG_PRODUCTS } from '../features/products/data/catalogProductsData';
import { ProductDetailHeroCard } from '../features/products/components/ProductDetailHeroCard';
import { ProductDetailCompositionCard } from '../features/products/components/ProductDetailCompositionCard';
import { ProductDetailHistoryCard } from '../features/products/components/ProductDetailHistoryCard';
import { ProductDetailReviewsCard } from '../features/products/components/ProductDetailReviewsCard';
import { loadKopkarProductReviews } from '../features/products/data/productReviewsReader';
import { StoProductFormModal } from '../features/sto/components/StoProductFormModal';
import { loadStoItems } from '../features/sto/data/stoData';
import {
  loadCustomCatalogProducts,
  loadProductInactivityMap,
  loadProductSanctionBlockMap,
  loadProductStatusMap,
  saveProductStatus,
} from '../features/products/data/productStatusStore';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';
import { ConfirmActionModal } from '../components/ui/ConfirmActionModal';
import { formatCurrencyIDR } from '../lib/utils';

/**
 * ProductDetailView (Halaman Detail Produk Mitra) — KK-SCR-008
 */
export const ProductDetailView: React.FC = () => {
  const { navigate } = useRouter();
  const { currentUser } = useKopkarRole();
  const { selectedProductId } = useProductStore();
  const isAdmin = currentUser.role === 'ADMIN_TOKO';
  const isReadOnly = currentUser.role !== 'ADMIN_TOKO';

  const allCatalog = [...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS];
  const stoItems = useMemo(() => loadStoItems(), []);
  const catalogMatch = allCatalog.find((p) => p.id === selectedProductId);
  const stoFallback = !catalogMatch
    ? stoItems.find((s) => s.productId === selectedProductId)
    : undefined;

  const catalogItem = catalogMatch ?? (stoFallback
    ? {
      id: stoFallback.productId,
      name: stoFallback.productName,
      kanjiName: stoFallback.kanjiName ?? stoFallback.productName,
      category: stoFallback.productType,
      productType: stoFallback.productType,
      subCategory: stoFallback.subCategory,
      price: stoFallback.sellingPrice,
      hpp: stoFallback.hpp,
      stock: stoFallback.physicalRemaining,
      unit: stoFallback.unit,
      supplier: stoFallback.supplierName,
      sourceType: stoFallback.sourceType,
      rating: 4.8,
      image: stoFallback.image ?? '/images/products/nagasari.jpg',
      ingredients: stoFallback.ingredients ?? [],
      isActive: true,
      productStatus: 'AKTIF' as CatalogProductStatus,
    }
    : allCatalog[0]);

  const stoMatch = stoItems.find(
    (s) =>
      s.productId === catalogItem.id ||
      s.productName.toLowerCase() === catalogItem.name.toLowerCase()
  );

  const savedStatusMap = loadProductStatusMap();
  const initialStatus: CatalogProductStatus =
    savedStatusMap[catalogItem.id] ??
    catalogItem.productStatus ??
    (catalogItem.isActive === false ? 'KURASI' : 'AKTIF');

  const [productStatus, setProductStatus] = useState<CatalogProductStatus>(initialStatus);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [confirmStatusOpen, setConfirmStatusOpen] = useState(false);
  const [editedName, setEditedName] = useState(catalogItem.name);
  const [editedPrice, setEditedPrice] = useState(catalogItem.price);
  const [activeTab, setActiveTab] = useState<'info' | 'composition' | 'reviews' | 'history'>('info');

  useEffect(() => {
    const savedMap = loadProductStatusMap();
    setProductStatus(
      savedMap[catalogItem.id] ??
      catalogItem.productStatus ??
      (catalogItem.isActive === false ? 'KURASI' : 'AKTIF')
    );
    setEditedName(catalogItem.name);
    setEditedPrice(catalogItem.price);
  }, [catalogItem.id, catalogItem.isActive, catalogItem.productStatus, catalogItem.name, catalogItem.price]);

  const reviews = useMemo(
    () => loadKopkarProductReviews(catalogItem.id, editedName),
    [catalogItem.id, editedName]
  );

  const sanctionBlock = loadProductSanctionBlockMap()[catalogItem.id];
  const inactivityDays = loadProductInactivityMap()[catalogItem.id] ?? 0;
  const isBlockedFromTurnOn = Boolean(sanctionBlock) || inactivityDays >= 30;

  const handleToggleActive = () => {
    if (isReadOnly || productStatus === 'KURASI') return;
    if (productStatus === 'NONAKTIF' && isBlockedFromTurnOn) return;
    const nextStatus: CatalogProductStatus = productStatus === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
    setProductStatus(nextStatus);
    saveProductStatus(catalogItem.id, nextStatus);
    logAdminChange({
      scope: 'products',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Ubah Status Produk',
      target: editedName,
      detail: `Status etalase diubah dari ${productStatus} ke ${nextStatus}`,
    });
  };

  const supplierName = catalogItem.supplier || stoMatch?.supplierName || 'Toko Fisik KOPKARSAI';
  const hpp = stoMatch?.hpp ?? Math.round(editedPrice * 0.8);
  const marginAmount = Math.max(0, editedPrice - hpp);
  const marginPercent = editedPrice > 0 ? Math.round((marginAmount / editedPrice) * 100) : 0;

  const liveTotalStock = stoMatch?.qtyIncoming ?? catalogItem.stock;
  const liveEtalaseStock = stoMatch?.stockEtalase ?? Math.ceil(liveTotalStock * 0.6);
  const liveOnlineStock = stoMatch?.stockIchibasai ?? Math.floor(liveTotalStock * 0.4);
  const isPerishable =
    stoMatch?.isPerishable ??
    (catalogItem.productType === 'Makanan Basah' || catalogItem.productType === 'Minuman');
  const isPoEligible = catalogItem.productType === 'Makanan Basah';

  const avgRatingLabel =
    reviews.length > 0
      ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1)
      : (catalogItem.rating ?? 4.8).toFixed(1);

  const DETAIL_TABS = [
    { key: 'info' as const, label: 'Informasi & Harga', icon: Info },
    { key: 'composition' as const, label: 'Komposisi & Simpan', icon: Package },
    { key: 'reviews' as const, label: `Rating & Ulasan (${reviews.length})`, icon: Star },
    { key: 'history' as const, label: 'Riwayat Versi', icon: ClipboardList },
  ];

  return (
    <div className="space-y-4 animate-fadeIn select-none">
      {/* 1. Header Bar: Tombol Kembali & Edit Produk */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <button
          type="button"
          onClick={() => navigate('/products')}
          className="flex items-center gap-1.5 text-xs font-sans font-medium text-[#14261E] hover:text-[#1F5C45] transition-colors cursor-pointer"
        >
          <ArrowLeft size={14} />
          <span>Kembali ke Katalog</span>
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/sto')}
            className="px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-xs font-medium text-[#526058] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <SlidersHorizontal size={13} className="text-[#165239]" />
            <span>Stok di Stok &amp; STO</span>
          </button>
          {isAdmin && (
            <button
              type="button"
              onClick={() => setIsEditOpen(true)}
              className="px-3.5 py-1.5 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Edit3 size={13} />
              <span>Edit Info Produk</span>
            </button>
          )}
        </div>
      </div>

      {/* 2. Hero Detail Card */}
      <ProductDetailHeroCard
        name={editedName}
        categoryTag={`${catalogItem.productType} · Gerai ${catalogItem.unit}${stoMatch?.sku ? ` · ${stoMatch.sku}` : ''}`}
        supplierName={supplierName}
        price={editedPrice}
        hpp={hpp}
        stockLabel={`${liveTotalStock} unit`}
        stockSublabel={`Fisik ${liveEtalaseStock} · Online ${liveOnlineStock}`}
        ratingLabel={avgRatingLabel}
        reviewCountLabel={`${reviews.length} ulasan`}
        productStatus={productStatus}
        isReadOnly={isReadOnly}
        image={catalogItem.image}
        onToggleActive={() => {
          if (!isReadOnly && productStatus !== 'KURASI') setConfirmStatusOpen(true);
        }}
      />

      <ConfirmActionModal
        isOpen={confirmStatusOpen}
        title={productStatus === 'AKTIF' ? `Nonaktifkan ${editedName}?` : `Aktifkan ${editedName}?`}
        description={`Status produk di etalase akan diubah menjadi ${productStatus === 'AKTIF'
          ? 'NONAKTIF (disembunyikan dari marketplace)'
          : 'AKTIF (tampil di marketplace)'
          }.`}
        confirmLabel={productStatus === 'AKTIF' ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan'}
        tone={productStatus === 'AKTIF' ? 'danger' : 'primary'}
        onConfirm={() => {
          handleToggleActive();
          setConfirmStatusOpen(false);
        }}
        onCancel={() => setConfirmStatusOpen(false)}
      />

      {/* 3. Detail Tabs Card */}
      <section className="bg-white border border-[#EAE4D3] rounded-2xl shadow-2xs overflow-hidden">
        <nav
          aria-label="Bagian Detail Produk"
          className="border-b border-[#F0EBDC] px-5 sm:px-6 flex items-center gap-6 overflow-x-auto"
        >
          {DETAIL_TABS.map((tab) => {
            const Icon = tab.icon;
            const isTabActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`relative py-3.5 text-[12.5px] inline-flex items-center gap-2 cursor-pointer transition-colors whitespace-nowrap ${isTabActive
                  ? 'text-[#165239] font-medium'
                  : 'text-[#7A867E] hover:text-[#18221D] font-normal'
                  }`}
              >
                <Icon size={14} className="shrink-0" />
                <span>{tab.label}</span>
                {isTabActive && (
                  <span
                    aria-hidden="true"
                    className="absolute bottom-0 inset-x-0 h-[2px] bg-[#165239] rounded-full"
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-5 sm:p-6">
          {activeTab === 'info' && (() => {
            const pctFisik =
              liveTotalStock > 0 ? Math.round((liveEtalaseStock / liveTotalStock) * 100) : 0;
            const statusPillCls =
              productStatus === 'AKTIF'
                ? 'bg-[#EAF4EE] border-[#B7DFC7] text-[#15803D]'
                : productStatus === 'KURASI'
                  ? 'bg-[#FEF3C7] border-[#FDE68A] text-[#B45309]'
                  : 'bg-[#FEE2E2] border-[#FCA5A5] text-[#B91C1C]';

            return (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
                {/* Kiri: Identitas & Status Produk */}
                <div className="lg:col-span-5 rounded-2xl border border-[#EAE4D3] bg-[#FAF8F2]/60 p-4 sm:p-5 flex flex-col justify-between space-y-3">
                  <div className="flex items-center gap-2.5 pb-2.5 border-b border-[#EAE4D3]">
                    <span className="w-8 h-8 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
                      <Store className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="text-[13.5px] font-medium text-[#18221D]">Informasi Produk</h3>
                      <p className="text-[11px] text-[#7A867E]">Identitas mitra, gerai &amp; layanan</p>
                    </div>
                  </div>

                  <div className="divide-y divide-[#EAE4D3]/80 text-[12.5px]">
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <span className="text-[#7A867E]">Sumber / Mitra</span>
                      <span className="font-medium text-[#18221D] text-right">{supplierName}</span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <span className="text-[#7A867E]">Kategori</span>
                      <span className="font-medium text-[#18221D] text-right">{catalogItem.productType}</span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <span className="text-[#7A867E]">Lokasi Gerai</span>
                      <span className="px-2 py-0.5 rounded-md bg-white border border-[#EAE4D3] text-[11px] font-medium text-[#18221D]">
                        {catalogItem.unit}
                      </span>
                    </div>
                    <div className="py-2.5 flex items-center justify-between gap-3">
                      <span className="text-[#7A867E]">Layanan Pemesanan</span>
                      <span className="font-medium text-[#18221D] text-right">
                        {isPoEligible ? 'Same-Day & Pre-Order H-1' : 'Same-Day (Etalase Toko)'}
                      </span>
                    </div>
                    <div className="pt-2.5 flex items-center justify-between gap-3">
                      <span className="text-[#7A867E]">Status Etalase</span>
                      <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-medium ${statusPillCls}`}>
                        {productStatus}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Kanan: Struktur Harga & Alokasi Stok STO */}
                <div className="lg:col-span-7 rounded-2xl border border-[#EAE4D3] bg-[#FAF8F2]/60 p-4 sm:p-5 flex flex-col justify-between space-y-4">
                  <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-[#EAE4D3]">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
                        <Package className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="text-[13.5px] font-medium text-[#18221D]">
                          Harga &amp; Alokasi Stok (STO)
                        </h3>
                        <p className="text-[11px] text-[#7A867E]">Struktur harga resmi &amp; sebaran stok terkini</p>
                      </div>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-white border border-[#EAE4D3] text-[11px] font-medium text-[#165239] tabular-nums">
                      Total: {liveTotalStock} unit
                    </span>
                  </div>

                  {/* 3 Kartu Harga */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div className="bg-white rounded-xl border border-[#EAE4D3] p-3">
                      <div className="text-[11px] text-[#7A867E]">HPP Mitra</div>
                      <div className="text-[15px] font-medium text-[#18221D] tabular-nums mt-0.5">
                        {formatCurrencyIDR(hpp)}
                      </div>
                    </div>
                    <div className="bg-white rounded-xl border border-[#EAE4D3] p-3">
                      <div className="text-[11px] text-[#7A867E]">Harga Jual Etalase</div>
                      <div className="text-[15px] font-medium text-[#165239] tabular-nums mt-0.5">
                        {formatCurrencyIDR(editedPrice)}
                      </div>
                    </div>
                    <div className="bg-[#EAF4EE]/70 rounded-xl border border-[#B7DFC7] p-3">
                      <div className="text-[11px] text-[#15803D]">Margin Koperasi</div>
                      <div className="text-[15px] font-medium text-[#165239] tabular-nums mt-0.5">
                        {formatCurrencyIDR(marginAmount)}{' '}
                        <span className="text-[11.5px]">({marginPercent}%)</span>
                      </div>
                    </div>
                  </div>

                  {/* Alokasi Fisik vs Online */}
                  <div className="bg-white rounded-xl border border-[#EAE4D3] p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <div>
                        <span className="text-[#7A867E]">Stok Fisik (Etalase): </span>
                        <strong className="font-medium text-[#18221D] tabular-nums">
                          {liveEtalaseStock} unit
                        </strong>
                      </div>
                      <div>
                        <span className="text-[#7A867E]">Stok Online (Marketplace): </span>
                        <strong className="font-medium text-[#B45309] tabular-nums">
                          {liveOnlineStock} unit
                        </strong>
                      </div>
                    </div>
                    <div className="w-full h-2 rounded-full bg-[#FEF3C7] overflow-hidden">
                      <div
                        className="h-full bg-[#165239] rounded-full transition-all"
                        style={{ width: `${pctFisik}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {activeTab === 'composition' && (
            <ProductDetailCompositionCard
              ingredients={
                stoMatch?.ingredients && stoMatch.ingredients.length > 0
                  ? stoMatch.ingredients
                  : ['Bahan Baku Pilihan', 'Kemasan Higienis']
              }
              handlingNotes={
                isPerishable
                  ? 'Produk makanan basah/segar: sisa harian wajib diambil saat STO Sore dan tidak boleh menginap (KK-BR-007).'
                  : 'Simpan di rak etalase toko yang kering, bersih, dan terhindar dari sinar matahari langsung.'
              }
            />
          )}

          {activeTab === 'reviews' && (
            <ProductDetailReviewsCard
              reviews={reviews}
              fallbackRating={catalogItem.rating ?? 4.8}
            />
          )}

          {activeTab === 'history' && <ProductDetailHistoryCard />}
        </div>
      </section>

      <StoProductFormModal
        isOpen={isEditOpen}
        hideStockAllocation
        onClose={() => setIsEditOpen(false)}
        modalTitle={`Edit Informasi Produk — ${editedName}`}
        initialStatus={productStatus === 'NONAKTIF' ? 'NONAKTIF' : 'AKTIF'}
        initialData={{
          productId: catalogItem.id,
          productName: editedName,
          supplierName,
          productType: catalogItem.productType,
          unit: catalogItem.unit,
          hpp,
          sellingPrice: editedPrice,
          stockEtalase: liveEtalaseStock,
          stockIchibasai: liveOnlineStock,
          qtyIncoming: liveTotalStock,
        }}
        onAddProduct={(updated, nextStatus) => {
          setEditedName(updated.productName);
          setEditedPrice(updated.sellingPrice);
          if (nextStatus && productStatus !== 'KURASI') {
            setProductStatus(nextStatus);
            saveProductStatus(catalogItem.id, nextStatus);
          }
          logAdminChange({
            scope: 'products',
            actorName: currentUser.name,
            actorRole: currentUser.roleLabel,
            action: 'Edit Info Produk',
            target: updated.productName,
            detail: `Harga ${formatCurrencyIDR(updated.sellingPrice)} · Status ${nextStatus ?? productStatus}`,
          });
        }}
      />

      <PageChangeLogCard scope="products" />
    </div>
  );
};
