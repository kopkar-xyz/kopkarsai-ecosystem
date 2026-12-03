import type { KopkarOrder } from '../features/orders/data/kopkarOrdersData';
import { loadReceiptSettings } from '../features/settings/data/storeSettingsData';

function maskNik(nik: string): string {
  if (nik.length <= 4) return nik;
  return nik.slice(0, Math.max(4, nik.length - 4)) + '****';
}

export function printKopkarOrderReceipt(
  order: KopkarOrder,
  paperOverride?: '58mm' | '80mm' | 'A4',
  isReprint = true
): void {
  const rc = loadReceiptSettings();
  const paper = paperOverride ?? rc.paperWidth;
  const widthCss = paper === '58mm' ? '58mm' : paper === '80mm' ? '80mm' : '190mm';
  const rowsHtml = order.items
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

  const nikDisplay = rc.maskCustomerNik ? maskNik(order.customerNik) : order.customerNik;

  const html = `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>E-Nota ${order.invoiceNumber}</title>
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
    ${rc.showLogo ? `<div style="font-weight:bold;font-size:13px;">${rc.logoText}</div>` : ''}
    <div style="font-weight:bold;">${rc.cooperativeName}</div>
    <div class="muted">${rc.outletName} · ${rc.address} · ${rc.phone}</div>
    <div style="font-weight:bold;margin-top:4px;">${rc.headerText} ${isReprint ? '(CETAK ULANG)' : ''}</div>
  </div>
  <div class="divider"></div>
  <div class="row"><span>Invoice</span><strong>${order.invoiceNumber}</strong></div>
  <div class="row"><span>Waktu</span><span>${order.createdAt}</span></div>
  <div class="row"><span>Jenis</span><span>${order.orderKind === 'PO' ? 'Pre-Order (PO)' : 'Same-Day'}</span></div>
  ${
    rc.showCustomerInfo
      ? `<div class="row"><span>Pembeli</span><span>${order.customerName} (${nikDisplay})</span></div>`
      : ''
  }
  <div class="row"><span>Lokasi</span><span>${order.deliveryLocationNote}</span></div>
  <div class="divider"></div>
  <table>${rowsHtml}</table>
  <div class="divider"></div>
  <div class="row total"><span>TOTAL FINAL</span><span>Rp ${order.totalAmount.toLocaleString('id-ID')}</span></div>
  ${
    order.manualRefundTotal && order.manualRefundTotal > 0
      ? `<div class="row" style="color:#B91C1C;margin-top:4px;"><span>Refund Manual (${order.manualRefundSettled ? 'Selesai' : 'Pending'})</span><strong>Rp ${order.manualRefundTotal.toLocaleString('id-ID')}</strong></div>`
      : ''
  }
  ${order.adjustmentSummary ? `<div class="muted" style="margin-top:4px;">Penyesuaian: ${order.adjustmentSummary}</div>` : ''}
  ${
    rc.showQrCode
      ? `<div class="divider"></div><div class="center"><strong>QR TOKEN: ${order.qrCodeToken}</strong></div>`
      : ''
  }
  <div class="divider"></div>
  <div class="center muted">
    <div>${rc.pickupGuide}</div>
    <div style="font-weight:bold;color:#18221D;margin-top:4px;">${rc.thankYouText}</div>
    <div>${rc.footerText}</div>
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
