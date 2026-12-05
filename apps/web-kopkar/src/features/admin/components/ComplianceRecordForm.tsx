import React, { useMemo, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import { ModalPortal } from '../../../components/ui/ModalPortal';
import type { ComplianceRecord } from '../../../types/kopkarAdmin';
import { CATALOG_PRODUCTS } from '../../products/data/catalogProductsData';
import { loadCustomCatalogProducts } from '../../products/data/productStatusStore';

interface ComplianceRecordFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (
    entityName: string,
    productName: string,
    issue: string,
    severity: ComplianceRecord['severity']
  ) => void;
}

export const ComplianceRecordForm: React.FC<ComplianceRecordFormProps> = ({
  isOpen,
  onClose,
  onSubmit,
}) => {
  const allProducts = useMemo(
    () => [...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS],
    []
  );

  const supplierOptions = useMemo(
    () =>
      Array.from(
        new Set(allProducts.map((p) => p.supplier || 'Toko Fisik KOPKARSAI'))
      ).sort(),
    [allProducts]
  );

  const [supplier, setSupplier] = useState<string>(supplierOptions[0] ?? 'Dapur Oishi Mitra');
  const supplierProducts = useMemo(
    () =>
      allProducts.filter(
        (p) => (p.supplier || 'Toko Fisik KOPKARSAI') === supplier
      ),
    [allProducts, supplier]
  );

  const [productName, setProductName] = useState<string>(
    supplierProducts[0]?.name ?? ''
  );
  const [issue, setIssue] = useState('');
  const [severity, setSeverity] = useState<ComplianceRecord['severity']>('Teguran 1');

  if (!isOpen) return null;

  const activeProductName = supplierProducts.some((p) => p.name === productName)
    ? productName
    : supplierProducts[0]?.name ?? '';
  const selectedProdObj = supplierProducts.find((p) => p.name === activeProductName);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!supplier || !issue.trim()) return;
    onSubmit(supplier, activeProductName, issue.trim(), severity);
    setIssue('');
    onClose();
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Tambah Laporan Sanksi"
      >
        <form
          onSubmit={handleSubmit}
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-lg bg-white rounded-2xl border border-[#EAE4D3] p-5 sm:p-6 space-y-4 shadow-2xl"
        >
          <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4.5 h-4.5" />
              </div>
              <div>
                <h3 className="text-[15.5px] font-medium text-[#18221D]">
                  Tambah Laporan &amp; Sanksi Mitra
                </h3>
                <p className="text-[11.5px] text-[#7A867E]">
                  Pilih mitra supplier dan produk terkait sebelum menetapkan sanksi.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal sanksi"
              className="p-1.5 rounded-lg hover:bg-[#FAF7EE] text-[#526058] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-[12px] text-[#526058] mb-1 font-medium">
                Mitra Supplier *
              </label>
              <select
                value={supplier}
                onChange={(e) => {
                  const nextSup = e.target.value;
                  setSupplier(nextSup);
                  const first = allProducts.find(
                    (p) => (p.supplier || 'Toko Fisik KOPKARSAI') === nextSup
                  );
                  setProductName(first?.name ?? '');
                }}
                className="w-full h-10 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl px-3 text-[12.5px] text-[#18221D]"
              >
                {supplierOptions.map((sup) => (
                  <option key={sup} value={sup}>
                    {sup}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[12px] text-[#526058] mb-1 font-medium">
                Produk Terkait *
              </label>
              <select
                value={activeProductName}
                onChange={(e) => setProductName(e.target.value)}
                className="w-full h-10 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl px-3 text-[12.5px] text-[#18221D]"
              >
                {supplierProducts.map((p) => (
                  <option key={p.id} value={p.name}>
                    {p.name} ({p.unit})
                  </option>
                ))}
              </select>
              {selectedProdObj?.image && (
                <div className="mt-2 flex items-center gap-2.5 p-2 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]">
                  <img
                    src={selectedProdObj.image}
                    alt={selectedProdObj.name}
                    className="w-10 h-10 rounded-lg object-cover border border-[#EAE4D3]"
                  />
                  <div className="text-[11.5px] text-[#526058]">
                    <div className="font-medium text-[#18221D]">{selectedProdObj.name}</div>
                    <div>{selectedProdObj.supplier} · {selectedProdObj.unit}</div>
                  </div>
                </div>
              )}
            </div>

            <div>
              <label className="block text-[12px] text-[#526058] mb-1 font-medium">
                Temuan Cacat Mutu / Pelanggaran SLA *
              </label>
              <textarea
                rows={3}
                required
                value={issue}
                onChange={(e) => setIssue(e.target.value)}
                placeholder="Mis. Kemasan bocor atau keterlambatan pengiriman..."
                className="w-full bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl p-3 text-[12.5px] focus:outline-none focus:border-[#165239]"
              />
            </div>

            <div>
              <label className="block text-[12px] text-[#526058] mb-1 font-medium">
                Tingkat Sanksi
              </label>
              <select
                value={severity}
                onChange={(e) => setSeverity(e.target.value as ComplianceRecord['severity'])}
                className="w-full h-10 bg-[#FAF8F2] border border-[#EAE4D3] rounded-xl px-3 text-[12.5px] text-[#18221D]"
              >
                <option value="Teguran 1">Teguran Tertulis</option>
                <option value="Teguran 2">Teguran 2</option>
                <option value="Skorsing 7-30 Hari">Skorsing 7–30 Hari</option>
                <option value="Blacklist Produk">Blacklist Produk</option>
                <option value="Suspend">Blacklist Supplier (Nonaktifkan Semua Produk)</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-[#F0EBDC] flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[12.5px] font-medium text-[#526058] cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12.5px] font-medium cursor-pointer"
            >
              Simpan Laporan
            </button>
          </div>
        </form>
      </div>
    </ModalPortal>
  );
};
