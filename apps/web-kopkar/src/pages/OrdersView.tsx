import React, { useState } from 'react';
import { useKopkarRole } from '../app/auth/RoleContext';
import { OrdersWeekCalendar, type WeekDay } from '../features/orders/components/OrdersWeekCalendar';
import { OrdersMetricCards } from '../features/orders/components/OrdersMetricCards';
import { OrdersHeaderBar } from '../features/orders/components/OrdersHeaderBar';
import {
  OrdersFilterToolbar,
  type OrderKindFilter,
  type OrderPriorityFilter,
  type OrderStatusFilter,
} from '../features/orders/components/OrdersFilterToolbar';
import { KopkarOrderQueueCard } from '../features/orders/components/KopkarOrderQueueCard';
import { KopkarQrScanModal } from '../features/orders/components/KopkarQrScanModal';
import {
  KopkarSubstitutionModal,
  type OrderAdjustmentPayload,
} from '../features/orders/components/KopkarSubstitutionModal';
import { KopkarOrderDetailDrawer } from '../features/orders/components/KopkarOrderDetailDrawer';
import { ConfirmActionModal } from '../components/ui/ConfirmActionModal';
import {
  INITIAL_KOPKAR_ORDERS,
  exportSalesReportExcel,
  type KopkarOrder,
  type KopkarOrderItem,
} from '../features/orders/data/kopkarOrdersData';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';

const WEEK_DAYS: WeekDay[] = [
  { dateStr: '2026-11-23', dayName: 'Sen', dateNum: 23, hasOrders: true },
  { dateStr: '2026-11-24', dayName: 'Sel', dateNum: 24, hasOrders: true },
  { dateStr: '2026-11-25', dayName: 'Rab', dateNum: 25, hasOrders: true },
  { dateStr: '2026-11-26', dayName: 'Kam', dateNum: 26, hasOrders: false },
  { dateStr: '2026-11-27', dayName: 'Jum', dateNum: 27, hasOrders: false },
  { dateStr: '2026-11-28', dayName: 'Sab', dateNum: 28, hasOrders: false },
  { dateStr: '2026-11-29', dayName: 'Min', dateNum: 29, hasOrders: false },
];

export const OrdersView: React.FC = () => {
  const { currentUser } = useKopkarRole();
  const isAdmin = currentUser.role === 'ADMIN_TOKO';
  const isSupplier = currentUser.role === 'SUPPLIER';
  const isHead = currentUser.role === 'KEPALA_KOPERASI';

  const [selectedDate, setSelectedDate] = useState('2026-11-24');
  const [orders, setOrders] = useState<KopkarOrder[]>(INITIAL_KOPKAR_ORDERS);
  const [statusFilter, setStatusFilter] = useState<OrderStatusFilter>('ALL');
  const [kindFilter, setKindFilter] = useState<OrderKindFilter>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<OrderPriorityFilter>('ALL');
  const [unitFilter, setUnitFilter] = useState<'ALL' | 'SAI-B' | 'SAI-T'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [isQrOpen, setIsQrOpen] = useState(false);
  const [audioPlayed, setAudioPlayed] = useState(false);
  const [audioEnabled, setAudioEnabled] = useState(true);
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null);
  const detailOrder = detailOrderId ? orders.find((o) => o.id === detailOrderId) ?? null : null;
  const [substTarget, setSubstTarget] = useState<{ orderId: string; item: KopkarOrderItem } | null>(null);
  const [confirmPrompt, setConfirmPrompt] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    action: () => void;
  } | null>(null);

  const supplierName = currentUser.supplierBusinessName ?? currentUser.name;
  const scopedOrders = isSupplier
    ? orders.filter(
        (o) =>
          o.orderKind === 'PO' &&
          o.items.some((i) => i.supplierName === supplierName)
      )
    : orders;

  const pendingCount = scopedOrders.filter((o) => o.status === 'MENUNGGU_CHECKLIST').length;
  const acceptablePendingCount = pendingCount;
  const readyCount = scopedOrders.filter((o) => o.status === 'SIAP_DIAMBIL').length;
  const completedCount = scopedOrders.filter((o) => o.status === 'SELESAI').length;
  const poCount = scopedOrders.filter((o) => o.orderKind === 'PO').length;
  const dailyCount = scopedOrders.filter((o) => o.orderKind === 'REGULER').length;
  const totalItemsCount = scopedOrders.reduce(
    (sum, o) => sum + o.items.reduce((s, it) => s + it.quantity, 0),
    0
  );
  const accumulatedTotal = scopedOrders.reduce((s, o) => s + o.totalAmount, 0);

  const statusTabs: Array<{ key: OrderStatusFilter; label: string; count: number }> = [
    { key: 'ALL', label: 'Semua', count: scopedOrders.length },
    { key: 'MENUNGGU', label: 'Menunggu', count: pendingCount },
    { key: 'SIAP', label: 'Siap Diambil', count: readyCount },
    { key: 'SELESAI', label: 'Selesai', count: completedCount },
  ];

  const filteredOrders = scopedOrders
    .filter((o) => {
      if (statusFilter === 'MENUNGGU' && o.status !== 'MENUNGGU_CHECKLIST') return false;
      if (statusFilter === 'SIAP' && o.status !== 'SIAP_DIAMBIL') return false;
      if (statusFilter === 'SELESAI' && o.status !== 'SELESAI') return false;
      if (kindFilter !== 'ALL' && o.orderKind !== kindFilter) return false;
      if (priorityFilter === 'GA' && !o.isGaPriority) return false;
      if (priorityFilter === 'UMUM' && o.isGaPriority) return false;
      if (unitFilter !== 'ALL' && o.unit !== unitFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          o.invoiceNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.items.some((i) => i.name.toLowerCase().includes(q))
        );
      }
      return true;
    })
    .sort((a, b) => (b.isGaPriority ? 1 : 0) - (a.isGaPriority ? 1 : 0));

  const toggleItem = (orderId: string, itemId: string) =>
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, items: o.items.map((it) => (it.id === itemId ? { ...it, isChecked: !it.isChecked } : it)) }
          : o
      )
    );

  const setStatus = (orderId: string, status: KopkarOrder['status']) => {
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
    if (target) {
      logAdminChange({
        scope: 'orders',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Ubah Status Pesanan',
        target: target.invoiceNumber,
        detail: `Status diubah menjadi ${status}`,
      });
    }
  };

  const handleAcceptAll = () => {
    setOrders((prev) =>
      prev.map((o) =>
        o.status === 'MENUNGGU_CHECKLIST'
          ? { ...o, status: 'SIAP_DIAMBIL', items: o.items.map((it) => ({ ...it, isChecked: true })) }
          : o
      )
    );
    logAdminChange({
      scope: 'orders',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Terima Semua Antrean',
      target: `${pendingCount} pesanan`,
      detail: 'Seluruh antrean MENUNGGU_CHECKLIST ditandai SIAP_DIAMBIL',
    });
  };

  const playIrasshaimaseAudio = () => {
    if (!audioEnabled) return;
    setAudioPlayed(true);
    setTimeout(() => setAudioPlayed(false), 1800);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance('いらっしゃいませ');
        utter.lang = 'ja-JP';
        utter.volume = 0.8;
        utter.rate = 0.95;
        window.speechSynthesis.speak(utter);
      } catch {
        // Abaikan jika browser membatasi speechSynthesis
      }
    }
  };

  const handleMarkRefundSettled = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, manualRefundSettled: true } : o))
    );
    if (target) {
      logAdminChange({
        scope: 'orders',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Selesaikan Refund Manual',
        target: target.invoiceNumber,
        detail: `Refund manual Rp ${(target.manualRefundTotal ?? 0).toLocaleString('id-ID')} ditandai sudah diselesaikan`,
      });
    }
  };

  const applyAdjustment = (payload: OrderAdjustmentPayload) => {
    const target = orders.find((o) => o.id === payload.orderId);
    const nowTime = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB';
    setOrders((prev) =>
      prev.map((o) => {
        if (o.id !== payload.orderId) return o;
        const nextItems = o.items
          .map((it) => {
            if (it.id !== payload.itemId) return it;
            if (payload.mode === 'REMOVE_REFUND') return null;
            return {
              ...it,
              name: payload.replacementName ? `${payload.replacementName} (Pengganti)` : it.name,
              quantity: payload.newQty,
              price: payload.newUnitPrice ?? it.price,
              note: payload.note,
              isChecked: true,
            };
          })
          .filter((it): it is KopkarOrderItem => it !== null);
        const nextTotal = nextItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
        const nextRefund = (o.manualRefundTotal ?? 0) + payload.refundDelta;
        return {
          ...o,
          items: nextItems,
          totalAmount: nextTotal,
          manualRefundTotal: nextRefund,
          manualRefundSettled: nextRefund > 0 ? false : o.manualRefundSettled,
          adjustmentSummary: payload.note,
          adjustmentHistory: [
            {
              timestamp: `Hari Ini · ${nowTime}`,
              adminName: currentUser.name,
              detail: payload.note,
              refundAmount: payload.refundDelta,
              method: payload.refundMethod,
            },
            ...(o.adjustmentHistory ?? []),
          ],
        };
      })
    );
    if (target) {
      logAdminChange({
        scope: 'orders',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Order Adjustment',
        target: target.invoiceNumber,
        detail: payload.note,
      });
    }
  };

  const togglePoSegregated = (orderId: string) => {
    const target = orders.find((o) => o.id === orderId);
    const nextVal = !target?.poSegregated;
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, poSegregated: nextVal } : o))
    );
    if (target) {
      logAdminChange({
        scope: 'orders',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Segregasi Rak PO',
        target: target.invoiceNumber,
        detail: nextVal
          ? `Dipisahkan ke Rak PO a.n. ${target.customerName}`
          : 'Tanda segregasi Rak PO dilepas',
      });
    }
  };

  const confirmPo = (orderId: string, confirmed: boolean, reason?: string) => {
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? { ...o, supplierPoStatus: confirmed ? 'CONFIRMED' : 'DECLINED', supplierRejectReason: reason }
          : o
      )
    );
    if (target) {
      logAdminChange({
        scope: 'orders',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: confirmed ? 'Konfirmasi Deal PO (WA)' : 'Catat Supplier Berhalangan',
        target: target.invoiceNumber,
        detail: confirmed
          ? 'Konfirmasi supplier via WhatsApp dicatat oleh Admin'
          : `Alasan: ${reason || 'Kuota penuh'}`,
      });
    }
  };

  const handleDispatchWaPo = (ord: KopkarOrder) => {
    logAdminChange({
      scope: 'orders',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Kirim PO via WhatsApp',
      target: ord.invoiceNumber,
      detail: `Redirect wa.me ke ${ord.items[0]?.supplierName || 'Supplier'} (${ord.items.map((i) => `${i.quantity}x ${i.name}`).join(', ')})`,
    });
  };

  return (
    <div className="space-y-4 animate-fadeIn select-none">
      <div className="bg-white rounded-2xl border border-[#EAE4D3] shadow-2xs">
        <OrdersHeaderBar
          isAdmin={isAdmin}
          isHead={isHead}
          isSupplier={isSupplier}
          audioPlayed={audioPlayed}
          audioEnabled={audioEnabled}
          onToggleAudioEnabled={() => setAudioEnabled((v) => !v)}
          onPlayAudio={playIrasshaimaseAudio}
          onOpenQr={() => setIsQrOpen(true)}
          onExportCsv={() => exportSalesReportExcel(scopedOrders)}
        />

        <OrdersWeekCalendar
          days={WEEK_DAYS}
          selectedDate={selectedDate}
          onSelectDate={setSelectedDate}
          onToday={() => setSelectedDate('2026-11-24')}
        />
      </div>

      <OrdersMetricCards
        pendingCount={pendingCount}
        pendingSubtitle={`${dailyCount} pesanan harian · ${poCount} PO katering`}
        totalItemsCount={totalItemsCount}
        volumeSubtitle={`${scopedOrders.length} transaksi · ${poCount} PO katering`}
        accumulatedTotal={accumulatedTotal}
        accumulatedSubtitle={`${completedCount} selesai · ${readyCount} siap diambil`}
      />

      <OrdersFilterToolbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        unitFilter={unitFilter}
        onUnitFilterChange={setUnitFilter}
        kindFilter={kindFilter}
        onKindFilterChange={setKindFilter}
        hideKindFilter={isSupplier}
        priorityFilter={priorityFilter}
        onPriorityFilterChange={setPriorityFilter}
        statusFilter={statusFilter}
        onStatusFilterChange={setStatusFilter}
        statusTabs={statusTabs}
        totalFilteredCount={filteredOrders.length}
        pendingCount={acceptablePendingCount}
        showAcceptAll={isAdmin}
        onAcceptAll={() =>
          setConfirmPrompt({
            title: 'Terima Semua Antrean Pesanan?',
            description: `Seluruh ${acceptablePendingCount} pesanan menunggu akan dicentang lengkap dan ditandai Siap Diambil.`,
            confirmLabel: 'Ya, Terima Semua',
            action: handleAcceptAll,
          })
        }
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filteredOrders.length === 0 ? (
          <div className="col-span-full bg-white rounded-2xl border border-[#EAE4D3] p-10 text-center text-[13px] text-[#7A867E]">
            Tidak ada pesanan yang sesuai filter ini.
          </div>
        ) : (
          filteredOrders.map((ord) => (
            <KopkarOrderQueueCard
              key={ord.id}
              order={ord}
              canCashierAct={isAdmin}
              canSupplierConfirmPo={isSupplier}
              onToggleItemCheck={toggleItem}
              onUpdateStatus={(id, status) => {
                if (status === 'SELESAI') {
                  setConfirmPrompt({
                    title: 'Konfirmasi Penyerahan Pesanan?',
                    description: `Pesanan ${ord.invoiceNumber} atas nama ${ord.customerName} akan ditandai Selesai.`,
                    confirmLabel: 'Ya, Serahkan Pesanan',
                    action: () => setStatus(id, status),
                  });
                } else {
                  setStatus(id, status);
                }
              }}
              onOpenSubstitution={(id, it) => setSubstTarget({ orderId: id, item: it })}
              onSupplierConfirmPo={(id, confirmed, reason) => {
                if (confirmed) {
                  setConfirmPrompt({
                    title: isSupplier ? 'Konfirmasi Sanggup Penuhi PO?' : 'Konfirmasi Kesepakatan PO via WhatsApp?',
                    description: isSupplier
                      ? `Pesanan PO ${ord.invoiceNumber} akan dikonfirmasi sanggup dipenuhi (SUPPLIER_CONFIRMED).`
                      : `Tandai pesanan PO ${ord.invoiceNumber} sudah disanggupi & disepakati harganya dengan supplier via WA.`,
                    confirmLabel: isSupplier ? 'Ya, Sanggup Penuhi' : 'Ya, Tandai Deal WA',
                    action: () => confirmPo(id, true),
                  });
                } else {
                  confirmPo(id, false, reason);
                }
              }}
              onTogglePoSegregated={togglePoSegregated}
              onDispatchWaPo={handleDispatchWaPo}
              onViewDetail={(ordItem) => setDetailOrderId(ordItem.id)}
            />
          ))
        )}
      </div>

      <KopkarQrScanModal
        isOpen={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        orders={orders}
        onConfirmPickup={(id) => setStatus(id, 'SELESAI')}
      />

      <KopkarSubstitutionModal
        isOpen={Boolean(substTarget)}
        onClose={() => setSubstTarget(null)}
        orderId={substTarget?.orderId ?? ''}
        item={substTarget?.item ?? null}
        onConfirmAdjustment={applyAdjustment}
      />

      <ConfirmActionModal
        isOpen={Boolean(confirmPrompt)}
        title={confirmPrompt?.title ?? ''}
        description={confirmPrompt?.description ?? ''}
        confirmLabel={confirmPrompt?.confirmLabel}
        onConfirm={() => {
          confirmPrompt?.action();
          setConfirmPrompt(null);
        }}
        onCancel={() => setConfirmPrompt(null)}
      />

      <KopkarOrderDetailDrawer
        order={detailOrder}
        canMarkRefundSettled={isAdmin}
        onMarkRefundSettled={handleMarkRefundSettled}
        onClose={() => setDetailOrderId(null)}
      />

      <PageChangeLogCard scope="orders" />
    </div>
  );
};
