export interface PrintableReceiptData {
  invoiceNumber: string;
  createdAt: string;
  customerName: string;
  customerNik: string;
  department?: string;
  orderKindLabel: string;
  deliveryMethodLabel: string;
  locationLabel: string;
  pickupDate?: string;
  paymentMethodLabel: string;
  qrCodeToken: string;
  totalAmount: number;
  manualRefundTotal?: number;
  adjustmentNote?: string;
  items: Array<{ name: string; quantity: number; price: number; note?: string }>;
}

export function maskNik(nik: string): string {
  if (nik.length <= 4) return nik;
  return nik.slice(0, Math.max(4, nik.length - 4)) + '****';
}

/**
 * Membuka jendela cetak browser dengan ukuran Thermal 58mm, 80mm, atau A4 / Save as PDF.
 */
export function openPrintableReceiptWindow(
  data: PrintableReceiptData,
  paper: '58mm' | '80mm' | 'A4',
  isReprint = false
): void {
  const widthCss = paper === '58mm' ? '58mm' : paper === '80mm' ? '80mm' : '190mm';
  const rowsHtml = data.items
    .map(
      (it) =>
        `<tr>
          <td style="padding:3px 0;vertical-align:top;"><strong>${it.quantity}x</strong> ${it.name}${
            it.note ? `<div style="font-size:10px;color:#555;font-style:italic;">${it.note}</div>` : ''
          }</td>
          <td style="padding:3px 0;text-align:right;white-space:nowrap;vertical-align:top;">Rp ${(it.price * it.quantity).toLocaleString('id-ID')}</td>
        </tr>`
    )
    .join('');

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>E-Nota ${data.invoiceNumber}</title>
  <style>
    @page { margin: ${paper === 'A4' ? '14mm' : '4mm'}; }
    body { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; margin: 0 auto; width: ${widthCss}; color: #18221D; font-size: ${paper === '58mm' ? '10.5px' : '11.5px'}; line-height: 1.45; }
    .center { text-align: center; }
    .divider { border-top: 1px dashed #999; margin: 8px 0; }
    table { width: 100%; border-collapse: collapse; }
    .row { display: flex; justify-content: space-between; gap: 8px; }
    .muted { color: #555; font-size: 10px; }
    .total { font-size: 13px; font-weight: bold; }
  </style>
</head>
<body>
  <div class="center">
    <div style="font-weight:bold;font-size:13px;">KOPERASI KARYAWAN PT SAI</div>
    <div class="muted">Gerai Lantai 2 · Kawasan Industri Ngoro</div>
    <div style="font-weight:bold;margin-top:4px;">E-NOTA DIGITAL ${isReprint ? '(CETAK ULANG)' : ''}</div>
  </div>
  <div class="divider"></div>
  <div class="row"><span>Invoice</span><strong>${data.invoiceNumber}</strong></div>
  <div class="row"><span>Waktu</span><span>${data.createdAt}</span></div>
  <div class="row"><span>Jenis</span><span>${data.orderKindLabel}</span></div>
  <div class="row"><span>Bayar</span><span>${data.paymentMethodLabel}</span></div>
  <div class="row"><span>Pembeli</span><span>${data.customerName} (${maskNik(data.customerNik)})</span></div>
  <div class="row"><span>Serah</span><span>${data.deliveryMethodLabel} · ${data.locationLabel}</span></div>
  ${data.pickupDate ? `<div class="row"><span>Ambil PO</span><strong>${data.pickupDate}</strong></div>` : ''}
  <div class="divider"></div>
  <table>${rowsHtml}</table>
  <div class="divider"></div>
  <div class="row total"><span>TOTAL FINAL</span><span>Rp ${data.totalAmount.toLocaleString('id-ID')}</span></div>
  ${
    data.manualRefundTotal && data.manualRefundTotal > 0
      ? `<div class="row" style="color:#B91C1C;margin-top:4px;"><span>Refund Manual</span><strong>Rp ${data.manualRefundTotal.toLocaleString('id-ID')}</strong></div>`
      : ''
  }
  ${data.adjustmentNote ? `<div class="muted" style="margin-top:4px;">Penyesuaian: ${data.adjustmentNote}</div>` : ''}
  <div class="divider"></div>
  <div class="center">
    <div style="font-weight:bold;letter-spacing:1px;">QR TOKEN: ${data.qrCodeToken}</div>
    <div class="muted" style="margin-top:4px;">Terima kasih telah berbelanja di KOPKARSAI!</div>
  </div>
  <script>window.onload = function(){ window.print(); };</script>
</body>
</html>`;

  const w = window.open('', '_blank', 'width=520,height=720');
  if (w) {
    w.document.open();
    w.document.write(html);
    w.document.close();
  }
}
