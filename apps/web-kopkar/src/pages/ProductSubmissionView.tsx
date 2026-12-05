import React, { useMemo, useState } from 'react';
import { AlertCircle, ArrowLeft, RefreshCw, ShieldCheck } from 'lucide-react';
import { useRouter } from '../app/router';
import { useKopkarRole } from '../app/auth/RoleContext';
import { CATALOG_PRODUCTS } from '../features/products/data/catalogProductsData';
import { loadCustomCatalogProducts } from '../features/products/data/productStatusStore';
import { useProductSubmission } from '../features/product-submission/hooks/useProductSubmission';
import { SubmissionSidebar } from '../features/product-submission/components/SubmissionSidebar';
import { SubmissionStep1Schedule } from '../features/product-submission/components/SubmissionStep1Schedule';
import { SubmissionStep2Data } from '../features/product-submission/components/SubmissionStep2Data';
import { SubmissionStep3Supply } from '../features/product-submission/components/SubmissionStep3Supply';
import { SubmissionStep4Pricing } from '../features/product-submission/components/SubmissionStep4Pricing';
import { SubmissionConfirmModal } from '../features/product-submission/components/SubmissionConfirmModal';
import { SubmissionSuccessModal } from '../features/product-submission/components/SubmissionSuccessModal';

/**
 * ProductSubmissionView (Formulir Pengajuan Produk Baru Mitra) — KK-SCR-007
 * Slicing 1:1 Presisi aistudio-src SubmitProductPage
 * Budget: < 200 LOC.
 */
export const ProductSubmissionView: React.FC = () => {
  const { navigate } = useRouter();
  const { currentUser } = useKopkarRole();
  const isMemberApplicant = currentUser.role === 'ANGGOTA';
  const backTarget = isMemberApplicant ? '/' : '/products';
  const [currentStep, setCurrentStep] = useState(1);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  const ownerName = currentUser.supplierBusinessName ?? currentUser.name;
  const isSupplierBlacklisted = useMemo(() => {
    try {
      const raw = localStorage.getItem('kopkar_blacklisted_suppliers_v1');
      if (!raw) return false;
      const list = JSON.parse(raw) as string[];
      return list.some((s) => s.toLowerCase() === ownerName.toLowerCase());
    } catch {
      return false;
    }
  }, [ownerName]);

  const supplierProducts = useMemo(() => {
    return [...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS]
      .filter((p) => (p.supplier || '').toLowerCase() === ownerName.toLowerCase())
      .slice(0, 3);
  }, [ownerName]);
  const isAtMaxLimit = supplierProducts.length >= 3;
  const [submissionMode, setSubmissionMode] = useState<'NEW' | 'REPLACE'>(() =>
    isAtMaxLimit ? 'REPLACE' : 'NEW'
  );
  const [replaceTargetId, setReplaceTargetId] = useState<string>(
    () => supplierProducts[0]?.id ?? ''
  );

  const {
    formData,
    errors,
    isSubmitting,
    showSuccessModal,
    lastSubmittedId,
    lastSubmittedIsDraft,
    marginAmount,
    marginPercent,
    updateField,
    addIngredient,
    removeIngredient,
    handleImageSelect,
    validate,
    submit,
    resetForm,
    setShowSuccessModal,
  } = useProductSubmission();

  const handleOpenConfirm = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (isSupplierBlacklisted) return;
    validate(false);
    setShowConfirmModal(true);
  };

  const handleConfirmSubmit = async () => {
    const ok = await submit(false);
    if (ok) setShowConfirmModal(false);
  };

  const errorMessages = Object.values(errors).filter(Boolean);

  return (
    <div className="space-y-5 animate-fadeIn select-none">
      {/* 1. Header Bar: Kembali ke Katalog */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
        <button
          type="button"
          onClick={() => navigate(backTarget)}
          className="inline-flex items-center gap-2 text-[13.5px] font-medium text-[#526058] hover:text-[#18221D] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isMemberApplicant ? 'Kembali ke Beranda' : 'Kembali ke Manajemen Produk'}</span>
        </button>

        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#EAF4EE] border border-[#B7DFC7] text-[11.5px] font-medium text-[#165239]">
          <ShieldCheck className="w-3.5 h-3.5" />
          <span>Anggota Aktif &amp; Terverifikasi ({currentUser.nik})</span>
        </span>
      </div>

      {/* 2. Grid 2 Kolom: Sidebar Stepper (Kiri) & Konten Form Multi-Step (Kanan) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Kolom Kiri: Stepper & Ringkasan Cepat */}
        <div className="lg:col-span-4 xl:col-span-3">
          <SubmissionSidebar
            currentStep={currentStep}
            onSelectStep={setCurrentStep}
            formData={formData}
            marginAmount={marginAmount}
            marginPercent={marginPercent}
          />
        </div>

        {/* Kolom Kanan: Langkah Form Aktif */}
        <div className="lg:col-span-8 xl:col-span-9 space-y-4">
          {isSupplierBlacklisted && (
            <div className="p-4 rounded-2xl bg-[#FEF2F2] border border-[#FCA5A5] text-xs text-[#991B1B] space-y-1">
              <div className="font-semibold text-[13px]">
                Akun Mitra Sedang Diblacklist (Suspend)
              </div>
              <p>
                Seluruh produk Anda dinonaktifkan sementara dan pengajuan produk baru dikunci sampai sanksi dicabut oleh Admin Toko.
              </p>
            </div>
          )}

          {/* Opsi Pengajuan Baru vs Penggantian Produk (Max 3 SKU per Supplier) */}
          <div className="bg-white rounded-2xl border border-[#EAE4D3] p-4 space-y-3 shadow-2xs">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-[13.5px] font-medium text-[#18221D]">
                  Jenis Pengajuan Produk ({supplierProducts.length}/3 SKU Terdaftar)
                </h3>
                <p className="text-[11.5px] text-[#7A867E]">
                  Maksimal 3 produk per supplier (termasuk status Aktif, Kurasi, &amp; Nonaktif).
                </p>
              </div>
              {isAtMaxLimit && (
                <span className="px-2.5 py-1 rounded-lg bg-[#FEF3C7] text-[#B45309] text-[11px] font-medium">
                  Kuota Penuh (3/3) · Wajib Ganti Produk Lama
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={isAtMaxLimit}
                onClick={() => setSubmissionMode('NEW')}
                className={`p-3 rounded-xl border text-left transition-colors ${
                  isAtMaxLimit
                    ? 'bg-[#FAF8F2] border-[#EAE4D3] opacity-50 cursor-not-allowed'
                    : submissionMode === 'NEW'
                      ? 'bg-[#EAF4EE] border-[#165239] text-[#165239] cursor-pointer'
                      : 'bg-white border-[#EAE4D3] hover:bg-[#FAF8F2] cursor-pointer'
                }`}
              >
                <div className="text-[12.5px] font-semibold">Pengajuan Produk Baru</div>
                <div className="text-[11px] text-[#7A867E] mt-0.5">
                  {isAtMaxLimit
                    ? 'Tidak tersedia karena kuota 3 produk sudah penuh.'
                    : 'Tambah produk baru ke slot yang masih tersedia.'}
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSubmissionMode('REPLACE')}
                className={`p-3 rounded-xl border text-left cursor-pointer transition-colors ${
                  submissionMode === 'REPLACE'
                    ? 'bg-[#EAF4EE] border-[#165239] text-[#165239]'
                    : 'bg-white border-[#EAE4D3] hover:bg-[#FAF8F2]'
                }`}
              >
                <div className="flex items-center gap-1.5 text-[12.5px] font-semibold">
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Penggantian Produk yang Sudah Ada</span>
                </div>
                <div className="text-[11px] text-[#7A867E] mt-0.5">
                  Gantikan salah satu dari {supplierProducts.length} produk lama Anda.
                </div>
              </button>
            </div>

            {submissionMode === 'REPLACE' && supplierProducts.length > 0 && (
              <div className="pt-1">
                <label className="block text-[11.5px] font-medium text-[#526058] mb-1">
                  Pilih Produk Lama yang Akan Digantikan
                </label>
                <select
                  value={replaceTargetId}
                  onChange={(e) => setReplaceTargetId(e.target.value)}
                  className="w-full h-9 px-3 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] text-[12px] text-[#18221D]"
                >
                  {supplierProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.productStatus ?? 'AKTIF'})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          {errorMessages.length > 0 && (
            <div className="p-3.5 rounded-xl bg-[#FEF2F2] border border-[#FECACA] text-xs text-[#991B1B] flex items-start gap-2.5">
              <AlertCircle size={16} className="shrink-0 mt-0.5 text-[#DC2626]" />
              <div>
                <p className="font-semibold">Lengkapi data pengajuan terlebih dahulu:</p>
                <ul className="list-disc pl-4 mt-1 space-y-0.5">
                  {errorMessages.map((msg) => (
                    <li key={msg}>{msg}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {currentStep === 1 && (
            <SubmissionStep1Schedule
              formData={formData}
              onChange={updateField}
              onNext={() => setCurrentStep(2)}
              onCancel={() => navigate('/products')}
            />
          )}

          {currentStep === 2 && (
            <SubmissionStep2Data
              formData={formData}
              onChange={updateField}
              onAddIngredient={addIngredient}
              onRemoveIngredient={removeIngredient}
              onImageSelect={handleImageSelect}
              onNext={() => setCurrentStep(3)}
              onPrev={() => setCurrentStep(1)}
            />
          )}

          {currentStep === 3 && (
            <SubmissionStep3Supply
              formData={formData}
              onChange={updateField}
              onNext={() => setCurrentStep(4)}
              onPrev={() => setCurrentStep(2)}
            />
          )}

          {currentStep === 4 && (
            <SubmissionStep4Pricing
              formData={formData}
              marginAmount={marginAmount}
              marginPercent={marginPercent}
              onChange={updateField}
              onSubmit={handleOpenConfirm}
              onPrev={() => setCurrentStep(3)}
              isSubmitting={isSubmitting}
            />
          )}
        </div>
      </div>

      {/* 3. Modal Konfirmasi Sebelum Pengiriman (Sesuai Aturan Koperasi) */}
      <SubmissionConfirmModal
        isOpen={showConfirmModal}
        formData={formData}
        validationErrors={errors}
        marginAmount={marginAmount}
        marginPercent={marginPercent}
        isSubmitting={isSubmitting}
        onClose={() => setShowConfirmModal(false)}
        onGoToStep={(step) => {
          setShowConfirmModal(false);
          setCurrentStep(step);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onConfirm={handleConfirmSubmit}
      />

      {/* 4. Modal Sukses Pengajuan Produk */}
      <SubmissionSuccessModal
        isOpen={showSuccessModal}
        submissionId={lastSubmittedId}
        isDraft={lastSubmittedIsDraft}
        formData={formData}
        marginAmount={marginAmount}
        marginPercent={marginPercent}
        onClose={() => setShowSuccessModal(false)}
        onNewSubmission={() => {
          resetForm();
          setCurrentStep(1);
        }}
        onViewTransactions={() => {
          setShowSuccessModal(false);
          navigate('/products');
        }}
        onViewCatalog={() => navigate('/products')}
      />
    </div>
  );
};
