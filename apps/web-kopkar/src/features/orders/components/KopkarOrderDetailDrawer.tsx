import React from 'react';
import { ArrowUpRight, CheckCircle2, Printer } from 'lucide-react';
import { SlideOverDrawer } from '../../../components/ui/SlideOverDrawer';
import type { KopkarOrder } from '../data/kopkarOrdersData';
import { printKopkarOrderReceipt } from '../../../lib/printReceipt';
import { useRouter } from '../../../app/router';
import { useProductStore } from '../../product-submission/context/ProductStoreContext';
import { CATALOG_PRODUCTS } from '../../products/data/catalogProductsData';
import { loadCustomCatalogProducts } from '../../products/data/productStatusStore';

interface KopkarOrderDetailDrawerProps {
  order: KopkarOrder | null;
  canMarkRefundSettled?: boolean;
  onMarkRefundSettled?: (orderId: string) => void;
  onClose: () => void;
}

export const KopkarOrderDetailDrawer: React.FC<KopkarOrderDetailDrawerProps> = ({
  order,
  canMarkRefundSettled = false,
  onMarkRefundSettled,
  onClose,
}) => {
  const { navigate } = useRouter();
  const { setSelectedProductId } = useProductStore();

  const handleOpenProductDetail = (itemName: string, supplierName: string) => {
    const allCatalog = [...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS];
    const cleanName = itemName.replace(/\s*\([^)]*\)\s*/g, '').trim().toLowerCase();
    const matched =
      allCatalog.find((p) => p.name.toLowerCase() === itemName.toLowerCase()) ??
      allCatalog.find((p) => p.name.toLowerCase().includes(cleanName) || cleanName.includes(p.name.toLowerCase())) ??
      allCatalog.find((p) => p.supplier?.toLowerCase() === supplierName.toLowerCase());

    onClose();
    if (matched) {
      setSelectedProductId(matched.id);
      navigate('/products/detail');
    } else {
      navigate('/products');
    }
  };

  return (
    <SlideOverDrawer
      open={Boolean(order)}
      onClose={onClose}
      maxWidthClass="sm:max-w-[460px]"
      closeAriaLabel="Tutup detail pesanan"
      header={
        order && (
          <div>
            <span className="px-2.5 py-0.5 rounded-full bg-[#EAF4EE] text-[#165239] text-[11px] font-medium">
              {order.orderKind === 'PO' ? 'PO · Melebihi Max Same-Day' : 'Pesanan Same-Day'} · {order.unit}
            </span>
            <h3 className="text-[18px] font-semibold text-[#18221D] mt-1.5 tabular-nums">
              {order.invoiceNumber}
            </h3>
            <p className="text-[12px] text-[#7A867E] mt-0.5">
              {order.customerName} · {order.customerNik}
            </p>
          </div>
        )
      }
      footer={
        order && (
          <div className="flex items-center justify-between gap-3 w-full">
            <button
              type="button"
              onClick={() => printKopkarOrderReceipt(order, '80mm', true)}
              className="px-4 py-2 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[#165239] text-[12.5px] font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Cetak Struk</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-5 py-2 rounded-xl bg-[#165239] hover:bg-[#12422E] text-white text-[12.5px] font-medium cursor-pointer transition-colors"
            >
              Tutup
            </button>
          </div>
        )
      }
    >
      {order && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#EAE4D3] bg-[#FAF8F2] p-4 space-y-2.5 text-[12.5px]">
            <div className="flex items-start justify-between gap-4">
              <span className="text-[#7A867E] shrink-0">Departemen</span>
              <span className="font-medium text-[#18221D] text-right">{order.department}</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="text-[#7A867E] shrink-0">Waktu &amp; Jadwal</span>
              <span className="font-medium text-[#18221D] text-right">{order.createdAt}</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="text-[#7A867E] shrink-0">Lokasi Serah</span>
              <span className="font-medium text-[#18221D] text-right">{order.deliveryLocationNote}</span>
            </div>
            <div className="flex items-start justify-between gap-4">
              <span className="text-[#7A867E] shrink-0">Token QR</span>
              <span className="font-mono font-semibold text-[#165239] text-right">{order.qrCodeToken}</span>
            </div>
          </div>

          <div className="rounded-2xl border border-[#EAE4D3] bg-white p-4 space-y-2.5">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A867E]">
              Rincian Item Pesanan
            </div>
            <div className="divide-y divide-[#F0EBDC]">
              {order.items.map((it) => (
                <div key={it.id} className="py-2.5 first:pt-0 last:pb-0 flex items-start justify-between gap-3 text-[12.5px]">
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold text-[#18221D]">
                      {it.quantity} × {it.name}
                    </div>
                    <div className="text-[11px] text-[#7A867E]">{it.supplierName}</div>
                    {it.note && <div className="text-[11px] text-[#B45309] italic mt-0.5">Catatan: {it.note}</div>}
                    <button
                      type="button"
                      onClick={() => handleOpenProductDetail(it.name, it.supplierName)}
                      className="mt-1.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#FAF8F2] hover:bg-[#EAF4EE] border border-[#EAE4D3] text-[11px] font-medium text-[#165239] cursor-pointer transition-colors"
                    >
                      <span>Lihat Detail Produk</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </button>
                  </div>
                  <div className="font-semibold text-[#18221D] tabular-nums shrink-0 whitespace-nowrap">
                    Rp {(it.price * it.quantity).toLocaleString('id-ID')}
                  </div>
                </div>
              ))}
            </div>
            <div className="pt-2.5 border-t border-[#F0EBDC] space-y-2">
              <div className="flex justify-between items-center">
                <span className="text-[12.5px] font-semibold">Total Pembayaran Final</span>
                <span className="text-[17px] font-bold text-[#165239] tabular-nums">
                  Rp {order.totalAmount.toLocaleString('id-ID')}
                </span>
              </div>
              {typeof order.manualRefundTotal === 'number' && order.manualRefundTotal > 0 && (
                <div className="p-2.5 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] flex flex-wrap items-center justify-between gap-2 text-[12px]">
                  <div className="text-[#B91C1C]">
                    Refund Manual: <strong className="tabular-nums">Rp {order.manualRefundTotal.toLocaleString('id-ID')}</strong>{' '}
                    ({order.manualRefundSettled ? 'Sudah Diselesaikan' : 'Belum Diselesaikan'})
                  </div>
                  {canMarkRefundSettled && !order.manualRefundSettled && onMarkRefundSettled && (
                    <button
                      type="button"
                      onClick={() => onMarkRefundSettled(order.id)}
                      className="px-2.5 py-1 rounded-lg bg-[#165239] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Tandai Refund Selesai</span>
                    </button>
                  )}
                </div>
              )}
              {order.adjustmentHistory && order.adjustmentHistory.length > 0 && (
                <div className="space-y-1.5 pt-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#7A867E]">
                    Riwayat Penyesuaian (Order Adjustment)
                  </div>
                  {order.adjustmentHistory.map((adj, idx) => (
                    <div key={idx} className="p-2 rounded-lg bg-[#FAF8F2] border border-[#EAE4D3] text-[11px] text-[#526058]">
                      <div className="font-semibold text-[#18221D]">{adj.adminName} · {adj.timestamp}</div>
                      <div>{adj.detail}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </SlideOverDrawer>
  );
};
