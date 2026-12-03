import React, { useState, useEffect } from 'react';
import { ArrowLeft } from 'lucide-react';
import { FoodProduct } from '../../../types/food';
import { Order, DeliveryMethod, PaymentMethod } from '../../../types/order';
import { UserProfile } from '../../../types/auth';
import { OrderSummaryCard } from '../components/OrderSummaryCard';
import { DeliveryStepPanel } from '../components/DeliveryStepPanel';
import { PaymentStepPanel } from '../components/PaymentStepPanel';

interface CheckoutViewProps {
  cart: { product: FoodProduct; quantity: number }[];
  currentUser?: UserProfile;
  onBackToCart: () => void;
  onSubmitOrder: (newOrder: Order) => void;
}

/**
 * CheckoutView — Alur Checkout 2 Langkah (MP-SCR-004 & MP-SCR-005)
 * Disesuaikan lebar max-w-[1140px], gap, font size, & font weight seperti OrdersView.
 * Budget: < 200 LOC.
 */
export const CheckoutView: React.FC<CheckoutViewProps> = ({
  cart,
  currentUser,
  onBackToCart,
  onSubmitOrder,
}) => {
  const [step, setStep] = useState<'DELIVERY' | 'PAYMENT'>('DELIVERY');
  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('PICKUP_KANTIN');
  const [deskLocation, setDeskLocation] = useState('');
  const [poPickupDate, setPoPickupDate] = useState(() => new Date(Date.now() + 86400000).toISOString().slice(0, 10));
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [isGaPriority, setIsGaPriority] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('QRIS_MANDIRI');
  const [proofImage, setProofImage] = useState<string | undefined>(undefined);
  const [customerName, setCustomerName] = useState(currentUser?.name || 'Budi Santoso');
  const [customerNik, setCustomerNik] = useState(currentUser?.nik || 'SAI-2021-PR08');
  const [department, setDepartment] = useState(currentUser?.department || 'Produksi SMT Line 3');

  // Stable invoice number for this checkout session
  const [invoiceNumber] = useState(
    () => `INV/SAI/${new Date().getFullYear()}${String(new Date().getMonth() + 1).padStart(2, '0')}/${Math.floor(1000 + Math.random() * 9000)}`
  );

  useEffect(() => {
    if (currentUser) {
      setCustomerName(currentUser.name);
      setCustomerNik(currentUser.nik);
      setDepartment(currentUser.department || 'Unit KOPKARSAI');
      if (currentUser.role !== 'GA') setIsGaPriority(false);
    }
  }, [currentUser]);

  const hasPoItems = cart.some(
    (c) => c.product.deliveryType === 'PO_H1' || c.quantity > 30
  );
  const totalAmount = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);

  const handleProcessOrder = () => {
    const newOrder: Order = {
      id: `ord-${Date.now()}`,
      invoiceNumber,
      createdAt: 'Baru Saja (Hari Ini)',
      customerName,
      customerNik,
      department,
      deliveryMethod,
      deliveryLocationNote: deliveryMethod === 'MEJA_KERJA' ? (deskLocation.trim() || undefined) : undefined,
      poPickupDate: hasPoItems ? poPickupDate : undefined,
      isGaPriority,
      paymentMethod,
      status: 'MENUNGGU_CHECKLIST',
      proofImage,
      items: cart.map((c) => ({
        id: c.product.id,
        name: c.product.name,
        kanjiName: c.product.kanjiName,
        price: c.product.price,
        quantity: c.quantity,
        image: c.product.image,
        deliveryType:
          c.quantity > 30 || c.product.deliveryType === 'PO_H1' || c.product.category === 'siap-santap'
            ? 'PO_H1'
            : 'SAME_DAY',
        isChecked: false,
      })),
      totalAmount,
      qrCodeToken: `SAI-QR-${Math.floor(1000 + Math.random() * 9000)}`,
    };
    setConfirmSubmitOpen(false);
    onSubmitOrder(newOrder);
  };

  return (
    <div className="w-full max-w-[1140px] mx-auto px-4 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-5 select-none">
      {/* 1. Header Konsisten seperti Pesanan Saya */}
      <div className="flex items-center gap-3.5 pb-1">
        <button
          type="button"
          onClick={() => (step === 'PAYMENT' ? setStep('DELIVERY') : onBackToCart())}
          className="w-9 h-9 rounded-xl bg-white border border-[#EAE3D5] flex items-center justify-center text-[#1A1615] hover:bg-[#FAF6F0] active:scale-95 transition-all cursor-pointer shadow-2xs"
          aria-label="Kembali"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>

        {step === 'DELIVERY' ? (
          <div>
            <h1 className="font-brush text-2xl sm:text-3xl text-[#83273B] font-semibold leading-tight">
              Checkout pesanan
            </h1>
            <p className="text-xs text-[#665E60] mt-0.5">
              Konfirmasi pesanan dan pilih cara pengambilan.
            </p>
          </div>
        ) : (
          <div>
            <h1 className="font-brush text-2xl sm:text-3xl text-[#83273B] font-semibold leading-tight">
              Pembayaran
            </h1>
            <p className="text-xs text-[#665E60] font-mono mt-0.5">
              {invoiceNumber}
            </p>
          </div>
        )}
      </div>

      {/* 2. Grid Dual-Column Layout (Kiri Form, Kanan Ringkasan) */}
      <div className="grid gap-4 lg:gap-7 lg:grid-cols-12 items-start">
        <div className="lg:col-span-8 space-y-4">
          {step === 'DELIVERY' ? (
            <DeliveryStepPanel
              customerName={customerName}
              customerNik={customerNik}
              department={department}
              deliveryMethod={deliveryMethod}
              onChangeDeliveryMethod={setDeliveryMethod}
              deskLocation={deskLocation}
              onChangeDeskLocation={setDeskLocation}
              hasPoItems={hasPoItems}
              poPickupDate={poPickupDate}
              onChangePoPickupDate={setPoPickupDate}
              isGaRole={currentUser?.role === 'GA'}
              isGaPriority={isGaPriority}
              onToggleGaPriority={setIsGaPriority}
            />
          ) : (
            <PaymentStepPanel
              totalAmount={totalAmount}
              paymentMethod={paymentMethod}
              onChangePaymentMethod={setPaymentMethod}
              proofImage={proofImage}
              onUploadProof={setProofImage}
            />
          )}
        </div>

        <div className="lg:col-span-4 lg:sticky lg:top-24">
          <OrderSummaryCard
            cart={cart}
            totalAmount={totalAmount}
            step={step}
            onSubmit={step === 'DELIVERY' ? () => setStep('PAYMENT') : () => setConfirmSubmitOpen(true)}
            isSubmitDisabled={step === 'PAYMENT' && !proofImage}
          />
        </div>
      </div>

      {confirmSubmitOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4" onClick={() => setConfirmSubmitOpen(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-white border border-[#EAE3D5] p-5 shadow-2xl space-y-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#83273B]">Konfirmasi Pesanan</span>
              <h3 className="text-[17px] font-bold text-[#1A1615] mt-1">
                {paymentMethod === 'TRANSFER_MANDIRI'
                  ? 'Kirim Pesanan & Bukti Transfer?'
                  : 'Kirim Pesanan & Bukti QRIS?'}
              </h3>
              <p className="text-xs text-[#665E60] mt-1.5 leading-relaxed">
                Total tagihan <strong>Rp {totalAmount.toLocaleString('id-ID')}</strong> atas nama <strong>{customerName}</strong> ({customerNik}) akan diteruskan ke kasir koperasi.
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#EAE3D5]">
              <button type="button" onClick={() => setConfirmSubmitOpen(false)} className="px-4 py-2 rounded-xl border border-[#EAE3D5] text-xs font-medium cursor-pointer">
                Cek Ulang
              </button>
              <button type="button" onClick={handleProcessOrder} className="px-4 py-2 rounded-xl bg-[#83273B] text-white text-xs font-semibold cursor-pointer">
                Ya, Kirim Pesanan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
