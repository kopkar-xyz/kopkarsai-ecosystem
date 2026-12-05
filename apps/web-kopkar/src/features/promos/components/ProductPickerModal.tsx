import React, { useMemo, useState } from 'react';
import { HelpCircle, Search, X } from 'lucide-react';
import { ModalPortal } from '../../../components/ui/ModalPortal';
import type { ProductItem } from '../../../components/ui/ProductCard';
import { formatCurrencyIDR } from '../../../lib/utils';
import { getProductStockCount } from '../data/promoCampaignStore';

interface ProductPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  products: ProductItem[];
  alreadySelectedIds: string[];
  onConfirm: (selectedIds: string[]) => void;
}

export const ProductPickerModal: React.FC<ProductPickerModalProps> = ({
  isOpen,
  onClose,
  products,
  alreadySelectedIds,
  onConfirm,
}) => {
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [searchField, setSearchField] = useState<'NAME' | 'SUPPLIER'>('NAME');
  const [query, setQuery] = useState('');
  const [onlyInStock, setOnlyInStock] = useState(true);
  const [checkedIds, setCheckedIds] = useState<string[]>(alreadySelectedIds);

  const categories = useMemo(
    () => Array.from(new Set(products.map((p) => p.productType))).sort(),
    [products]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return products.filter((p) => {
      if (categoryFilter !== 'ALL' && p.productType !== categoryFilter) return false;
      if (onlyInStock && getProductStockCount(p) <= 0) return false;
      if (!q) return true;
      const target =
        searchField === 'NAME' ? p.name : p.supplier || 'Toko Fisik KOPKARSAI';
      return target.toLowerCase().includes(q);
    });
  }, [products, categoryFilter, onlyInStock, query, searchField]);

  if (!isOpen) return null;

  const allChecked =
    filtered.length > 0 && filtered.every((p) => checkedIds.includes(p.id));

  const toggleAll = () => {
    if (allChecked) {
      setCheckedIds((prev) =>
        prev.filter((id) => !filtered.some((p) => p.id === id))
      );
    } else {
      setCheckedIds((prev) =>
        Array.from(new Set([...prev, ...filtered.map((p) => p.id)]))
      );
    }
  };

  const toggleOne = (id: string) => {
    setCheckedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <ModalPortal>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/50 backdrop-blur-xs"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Pilih Produk"
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="w-full max-w-3xl max-h-[88vh] bg-white rounded-2xl border border-[#EAE4D3] shadow-2xl flex flex-col overflow-hidden"
        >
          {/* Header */}
          <div className="px-5 py-4 border-b border-[#F0EBDC] flex items-center justify-between">
            <h3 className="text-[16px] font-medium text-[#18221D]">Pilih Produk</h3>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup modal pilih produk"
              className="p-1.5 rounded-lg hover:bg-[#FAF7EE] text-[#526058] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Filter Bar */}
          <div className="px-5 py-3.5 border-b border-[#F0EBDC] bg-[#FAF8F2]/60 space-y-2.5">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
              <div className="sm:col-span-4 flex items-center gap-2">
                <span className="text-[12px] text-[#526058] shrink-0">Kategori</span>
                <select
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full h-9 px-2.5 rounded-xl border border-[#EAE4D3] bg-white text-[12px] text-[#18221D]"
                >
                  <option value="ALL">Semua Kategori</option>
                  {categories.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-8 flex items-center gap-2">
                <span className="text-[12px] text-[#526058] shrink-0">Cari</span>
                <select
                  value={searchField}
                  onChange={(e) =>
                    setSearchField(e.target.value as 'NAME' | 'SUPPLIER')
                  }
                  className="h-9 px-2.5 rounded-xl border border-[#EAE4D3] bg-white text-[12px] text-[#18221D]"
                >
                  <option value="NAME">Nama Produk</option>
                  <option value="SUPPLIER">Mitra / Toko</option>
                </select>
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Mohon masukkan"
                    className="w-full h-9 pl-8 pr-3 rounded-xl border border-[#EAE4D3] bg-white text-[12px] text-[#18221D] focus:outline-none focus:border-[#165239]"
                  />
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setCategoryFilter('ALL');
                  setQuery('');
                  setOnlyInStock(true);
                }}
                className="px-3 py-1 rounded-lg border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[11.5px] font-medium text-[#526058] cursor-pointer"
              >
                Atur ulang
              </button>

              <label className="inline-flex items-center gap-2 text-[12px] text-[#18221D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={onlyInStock}
                  onChange={(e) => setOnlyInStock(e.target.checked)}
                  className="rounded border-[#C8C0AB] text-[#165239] focus:ring-[#165239]"
                />
                <span>Hanya menampilkan produk yang tersedia</span>
              </label>
            </div>
          </div>

          {/* Product Table */}
          <div className="flex-1 overflow-y-auto">
            <table className="w-full text-left border-collapse text-[12.5px]">
              <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11.5px] text-[#526058] sticky top-0 z-10">
                <tr>
                  <th className="py-2.5 pl-5 pr-2 w-10">
                    <input
                      type="checkbox"
                      checked={allChecked}
                      onChange={toggleAll}
                      aria-label="Pilih semua produk"
                      className="rounded border-[#C8C0AB] text-[#165239]"
                    />
                  </th>
                  <th className="py-2.5 px-3 font-medium">Produk</th>
                  <th className="py-2.5 px-3 font-medium">Penjualan</th>
                  <th className="py-2.5 px-3 font-medium">Harga</th>
                  <th className="py-2.5 px-5 font-medium">
                    <span className="inline-flex items-center gap-1" title="Total stok gudang, fisik & online">
                      Stok
                      <HelpCircle className="w-3.5 h-3.5 text-[#7A867E]" />
                    </span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBDC]">
                {filtered.map((p) => {
                  const stock = getProductStockCount(p);
                  const checked = checkedIds.includes(p.id);
                  return (
                    <tr
                      key={p.id}
                      onClick={() => toggleOne(p.id)}
                      className={`cursor-pointer transition-colors ${
                        checked ? 'bg-[#EAF4EE]/45' : 'hover:bg-[#FAF8F2]'
                      }`}
                    >
                      <td className="py-3 pl-5 pr-2" onClick={(e) => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleOne(p.id)}
                          aria-label={`Pilih ${p.name}`}
                          className="rounded border-[#C8C0AB] text-[#165239]"
                        />
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={p.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=120'}
                            alt={p.name}
                            className="w-10 h-10 rounded-lg object-cover border border-[#EAE4D3] shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-[#18221D] truncate">{p.name}</div>
                            <div className="text-[11px] text-[#7A867E]">
                              {p.supplier || 'Toko Fisik KOPKARSAI'} · {p.unit}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[#526058]">
                        {Math.max(5, p.stock + 12)}
                      </td>
                      <td className="py-3 px-3 tabular-nums text-[#18221D]">
                        {formatCurrencyIDR(p.price)}
                      </td>
                      <td className="py-3 px-5 tabular-nums text-[#165239] font-medium">
                        {stock}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="px-5 py-3.5 border-t border-[#F0EBDC] bg-white flex items-center justify-between gap-3">
            <span className="text-[12px] text-[#7A867E]">
              {checkedIds.length} produk dipilih
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[12.5px] font-medium text-[#526058] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  onConfirm(checkedIds);
                  onClose();
                }}
                className="px-5 py-2 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12.5px] font-medium cursor-pointer"
              >
                Konfirmasi
              </button>
            </div>
          </div>
        </div>
      </div>
    </ModalPortal>
  );
};
