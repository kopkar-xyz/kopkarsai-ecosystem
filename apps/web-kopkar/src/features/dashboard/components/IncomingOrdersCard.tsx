import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { useRouter } from '../../../app/router';
import { useKopkarRole } from '../../../app/auth/RoleContext';
import { ConfirmActionModal } from '../../../components/ui/ConfirmActionModal';
import { logAdminChange } from '../../audit/data/adminChangeLog';
import { INITIAL_KOPKAR_ORDERS, type KopkarOrder } from '../../orders/data/kopkarOrdersData';

interface IncomingOrdersCardProps {
  className?: string;
}

/**
 * IncomingOrdersCard — Tabel Antrean Pesanan Masuk (sinkron dengan INITIAL_KOPKAR_ORDERS)
 * Menyediakan aksi cepat Terima (Admin) & Sanggup (Supplier) langsung dari Dashboard.
 */
export const IncomingOrdersCard: React.FC<IncomingOrdersCardProps> = ({ className = '' }) => {
  const { navigate } = useRouter();
  const { currentUser } = useKopkarRole();
  const [orders, setOrders] = useState<KopkarOrder[]>(INITIAL_KOPKAR_ORDERS);
  const [confirmTarget, setConfirmTarget] = useState<{
    order: KopkarOrder;
    kind: 'ADMIN_ACCEPT' | 'SUPPLIER_ACCEPT';
  } | null>(null);

  const isSupplier = currentUser.role === 'SUPPLIER';
  const isAdmin = currentUser.role === 'ADMIN_TOKO';
  const supplierName = currentUser.supplierBusinessName ?? currentUser.name;

  const visibleOrders = isSupplier
    ? orders.filter(
        (o) =>
          o.orderKind === 'PO' &&
          o.items.some((it) => it.supplierName === supplierName)
      )
    : orders;

  const getInitials = (name: string) =>
    name
      .split(' ')
      .slice(0, 2)
      .map((w) => w[0])
      .join('')
      .toUpperCase();

  const handleConfirmQuickAction = () => {
    if (!confirmTarget) return;
    const { order, kind } = confirmTarget;
    if (kind === 'SUPPLIER_ACCEPT') {
      setOrders((prev) =>
        prev.map((o) => (o.id === order.id ? { ...o, supplierPoStatus: 'CONFIRMED' } : o))
      );
    } else {
      setOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status: 'SIAP_DIAMBIL',
                items: o.items.map((it) => ({ ...it, isChecked: true })),
              }
            : o
        )
      );
      logAdminChange({
        scope: 'orders',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Terima Cepat (Dashboard)',
        target: order.invoiceNumber,
        detail: `Pesanan ${order.customerName} ditandai SIAP_DIAMBIL dari Dashboard`,
      });
    }
    setConfirmTarget(null);
  };

  return (
    <div className={`rounded-2xl bg-white border border-[#EAE4D3] p-5 shadow-xs flex flex-col justify-between h-full select-none ${className}`}>
      <div className="flex items-start justify-between gap-3 mb-3 pb-2 border-b border-[#F0EBDC]">
        <div>
          <div className="flex items-center gap-2.5">
            <h3 className="font-okashi text-[20px] text-[#18221D]">
              {isSupplier ? 'Pesanan PO Masuk' : 'Pesanan masuk'}
            </h3>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[#EAF4EE] text-[#15803D]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#15803D] animate-pulse" />
              Live
            </span>
          </div>
          <p className="text-[12px] text-[#7A867E] mt-0.5">
            {isSupplier
              ? `Khusus pesanan PO (${supplierName}) — terima langsung atau kelola di menu Pesanan`
              : 'Pesanan terbaru (Same-Day & PO), sinkron dengan menu Pesanan Masuk & PO'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => navigate('/orders')}
          className="px-3 py-1.5 rounded-xl border border-[#EAE4D3] text-[12.5px] font-medium text-[#18221D] bg-white hover:bg-[#FAF7EE] transition-colors cursor-pointer"
        >
          Lihat semua
        </button>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[540px]">
          <thead>
            <tr className="bg-[#F6F2E6] text-[12px] font-medium text-[#526058]">
              <th className="rounded-l-xl py-2.5 px-3">Pemesan &amp; Invoice</th>
              <th className="py-2.5 px-3">Pesanan</th>
              <th className="py-2.5 px-3 text-right">Total</th>
              <th className="py-2.5 px-3 text-center">Status</th>
              <th className="rounded-r-xl py-2.5 px-3 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#F0EBDC] text-[13px]">
            {visibleOrders.length === 0 ? (
              <tr>
                <td colSpan={5} className="py-8 text-center text-xs text-[#7A867E]">
                  Belum ada pesanan PO masuk untuk {supplierName}.
                </td>
              </tr>
            ) : (
              visibleOrders.slice(0, 5).map((ord) => {
                const itemsSummary = ord.items.map((i) => `${i.quantity}× ${i.name}`).join(', ');
                const totalQty = ord.items.reduce((s, i) => s + i.quantity, 0);
                const statusLabel =
                  ord.status === 'SELESAI'
                    ? 'Selesai'
                    : ord.status === 'SIAP_DIAMBIL'
                      ? 'Siap Diambil'
                      : ord.orderKind === 'PO'
                        ? ord.supplierPoStatus === 'CONFIRMED'
                          ? 'Disanggupi'
                          : 'Menunggu'
                        : 'Menunggu';

                const showSupplierAccept =
                  isSupplier && ord.orderKind === 'PO' && ord.supplierPoStatus === 'PENDING';
                const showAdminAccept = isAdmin && ord.status === 'MENUNGGU_CHECKLIST';

                return (
                  <tr key={ord.id} className="hover:bg-[#FAF7EE]/75 transition-colors">
                    <td className="py-3 px-3 align-middle">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-[#EAF4EE] text-[#165239] text-xs font-semibold flex items-center justify-center shrink-0">
                          {getInitials(ord.customerName)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-semibold text-[#18221D] truncate leading-tight">{ord.customerName}</div>
                          <div className="text-[11px] text-[#7A867E] mt-0.5 leading-tight font-mono">
                            {ord.invoiceNumber} · {ord.unit}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 align-middle max-w-[260px]">
                      <div className="font-medium text-[#18221D] truncate">{itemsSummary}</div>
                      <span className="text-[11.5px] text-[#7A867E]">
                        {totalQty} pcs · {ord.orderKind === 'PO' ? 'PO' : 'Same-Day'}
                      </span>
                    </td>
                    <td className="py-3 px-3 align-middle text-right font-semibold text-[#18221D] tabular-nums whitespace-nowrap">
                      Rp {ord.totalAmount.toLocaleString('id-ID')}
                    </td>
                    <td className="py-3 px-3 align-middle text-center whitespace-nowrap">
                      <span
                        className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded-md ${
                          ord.status === 'SELESAI'
                            ? 'bg-[#EAF4EE] text-[#15803D]'
                            : ord.status === 'SIAP_DIAMBIL' || ord.supplierPoStatus === 'CONFIRMED'
                              ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                              : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {statusLabel}
                      </span>
                    </td>
                    <td className="py-3 px-3 align-middle text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        {showSupplierAccept && (
                          <button
                            type="button"
                            onClick={() => setConfirmTarget({ order: ord, kind: 'SUPPLIER_ACCEPT' })}
                            className="px-3 py-1.5 rounded-lg bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Terima PO</span>
                          </button>
                        )}
                        {showAdminAccept && (
                          <button
                            type="button"
                            onClick={() => setConfirmTarget({ order: ord, kind: 'ADMIN_ACCEPT' })}
                            className="px-3 py-1.5 rounded-lg bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            <span>Terima</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => navigate('/orders')}
                          className="px-3 py-1.5 rounded-lg border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[#18221D] text-[12px] font-medium transition-colors cursor-pointer"
                        >
                          Lihat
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

      <ConfirmActionModal
        isOpen={Boolean(confirmTarget)}
        eyebrow={confirmTarget?.kind === 'SUPPLIER_ACCEPT' ? 'Konfirmasi Mitra Supplier' : 'Konfirmasi Admin Toko'}
        title={
          confirmTarget?.kind === 'SUPPLIER_ACCEPT'
            ? `Terima & Sanggup Penuhi ${confirmTarget.order.invoiceNumber}?`
            : `Terima Pesanan ${confirmTarget?.order.invoiceNumber ?? ''}?`
        }
        description={
          confirmTarget?.kind === 'SUPPLIER_ACCEPT'
            ? `Pesanan PO dari ${confirmTarget.order.customerName} akan dikonfirmasi sanggup dipenuhi.`
            : `Seluruh item pesanan ${confirmTarget?.order.customerName ?? ''} akan dicentang dan ditandai Siap Diambil.`
        }
        confirmLabel={confirmTarget?.kind === 'SUPPLIER_ACCEPT' ? 'Ya, Terima PO' : 'Ya, Terima Pesanan'}
        onConfirm={handleConfirmQuickAction}
        onCancel={() => setConfirmTarget(null)}
      />
    </div>
  );
};
