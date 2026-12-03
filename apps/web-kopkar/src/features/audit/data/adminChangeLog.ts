export type AdminLogScope =
  | 'orders'
  | 'sto'
  | 'products'
  | 'members'
  | 'samples'
  | 'settings'
  | 'verification'
  | 'suppliers'
  | 'approval';

export interface AdminChangeLogEntry {
  id: string;
  scope: AdminLogScope;
  timestamp: string;
  actorName: string;
  actorRole: string;
  action: string;
  target: string;
  detail: string;
}

const STORAGE_KEY = 'kopkar_admin_change_logs_v1';

const INITIAL_LOGS: AdminChangeLogEntry[] = [
  {
    id: 'log-init-sto-1',
    scope: 'sto',
    timestamp: '26 Nov 2026 · 07:10 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Atur Alokasi Stok',
    target: 'Nagasari (KOP-JJS-001)',
    detail: 'Stok Fisik (Etalase): 20 pcs · Stok Online: 14 pcs',
  },
  {
    id: 'log-init-ord-1',
    scope: 'orders',
    timestamp: '26 Nov 2026 · 08:22 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Checklist & Siap Diambil',
    target: 'INV/SAI/202611/0430',
    detail: '2 item dicentang dan diverifikasi siap ambil di kasir',
  },
  {
    id: 'log-init-prd-1',
    scope: 'products',
    timestamp: '25 Nov 2026 · 15:40 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Aktifkan Diskon Produk',
    target: 'Nagasari',
    detail: 'Diskon Umum 10% · Diskon Anggota 13% · Visible: Semua Pembeli',
  },
  {
    id: 'log-init-mem-1',
    scope: 'members',
    timestamp: '24 Nov 2026 · 11:05 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Sinkron Master Role',
    target: 'Dapur Oishi Mitra',
    detail: 'Peran ditetapkan sebagai SUPPLIER · Status AKTIF',
  },
  {
    id: 'log-init-set-1',
    scope: 'settings',
    timestamp: '24 Nov 2026 · 09:00 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Update Pengaturan Toko',
    target: 'Batas PO & Kontak WA',
    detail: 'Ambang batas PO > 30 pcs same-day · Cut-off 15:00 WIB',
  },
  {
    id: 'log-init-smp-1',
    scope: 'samples',
    timestamp: '22 Nov 2026 · 14:15 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Update Status Sampel Fisik',
    target: 'Roti Gandum Cokelat Serat Tinggi',
    detail: 'Dinyatakan OK dan masuk katalog aktif etalase',
  },
  {
    id: 'log-init-sup-1',
    scope: 'suppliers',
    timestamp: '24 Nov 2026 · 09:20 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Catat Teguran Tertulis',
    target: 'DEF-2026-001 · UMKM Berkah Rasa',
    detail: 'Kemasan mika terbuka & rembes minyak di rak display',
  },
  {
    id: 'log-init-ver-1',
    scope: 'verification',
    timestamp: '23 Nov 2026 · 10:30 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Verifikasi KTP & NIK Anggota',
    target: 'Fajar Nugroho (SAI-2026-139)',
    detail: 'Lolos verifikasi awal & diteruskan ke tahap otorisasi akhir (Monitor: Kepala Toko)',
  },
  {
    id: 'log-init-app-1',
    scope: 'approval',
    timestamp: '23 Nov 2026 · 16:00 WIB',
    actorName: 'Budi Hartono',
    actorRole: 'Admin Toko',
    action: 'Sahkan Pengajuan Mitra',
    target: 'Kedai Kopi Sahabat',
    detail: 'Disetujui aktif sebagai mitra penyedia minuman kemasan',
  },
];

export function loadAdminChangeLogs(scope?: AdminLogScope): AdminChangeLogEntry[] {
  let all = INITIAL_LOGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as AdminChangeLogEntry[];
      if (Array.isArray(parsed) && parsed.length > 0) all = parsed;
    }
  } catch {
    // Gunakan fallback default
  }
  return scope ? all.filter((entry) => entry.scope === scope) : all;
}

export function logAdminChange(
  entry: Omit<AdminChangeLogEntry, 'id' | 'timestamp'>
): AdminChangeLogEntry[] {
  const now = new Date();
  const formatted =
    now.toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ' · ' +
    now.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) +
    ' WIB';

  const newEntry: AdminChangeLogEntry = {
    ...entry,
    id: `log-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    timestamp: formatted,
  };

  const current = loadAdminChangeLogs();
  const next = [newEntry, ...current].slice(0, 150);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Abaikan jika storage penuh
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('kopkar-admin-log-updated'));
  }
  return next;
}
