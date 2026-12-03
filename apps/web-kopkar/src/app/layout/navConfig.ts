import {
  BarChart3,
  ShoppingBag,
  Package,
  Wallet,
  ClipboardList,
  FlaskConical,
  History,
  UserCheck,
  AlertOctagon,
  SlidersHorizontal,
  Users,
  type LucideIcon,
} from 'lucide-react';
import type { RoutePath } from '../router';

export interface NavItemConfig {
  path: RoutePath;
  label: string;
  icon: LucideIcon;
  badge?: number | string;
}

export interface NavGroup {
  groupTitle: string;
  items: NavItemConfig[];
}

export interface PageHeaderMeta {
  title: string;
  kanji: string;
}

export const NAV_GROUPS: NavGroup[] = [
  {
    groupTitle: 'Menu Anggota',
    items: [
      { path: '/', label: 'Beranda Koperasi', icon: BarChart3 },
      { path: '/orders', label: 'Pesanan Masuk & PO', icon: ShoppingBag, badge: 2 },
      { path: '/products', label: 'Manajemen Katalog & Mitra', icon: Package },
      { path: '/sto', label: 'Stok & STO', icon: ClipboardList },
      { path: '/financial', label: 'Layanan SinJam', icon: Wallet },
      { path: '/settings', label: 'Pengaturan Toko', icon: SlidersHorizontal },
    ],
  },
  {
    groupTitle: 'Mitra Supplier',
    items: [
      { path: '/supplier/samples', label: 'Uji Sampel Fisik', icon: FlaskConical },
      { path: '/supplier/revisions', label: 'Log Siklus Revisi', icon: History },
    ],
  },
  {
    groupTitle: 'Admin & Otorisasi',
    items: [
      { path: '/admin/verification', label: 'Verifikasi & Otorisasi Anggota', icon: UserCheck, badge: 1 },
      { path: '/admin/members', label: 'Master Data Anggota', icon: Users },
      { path: '/admin/suppliers', label: 'Monitoring & Sanksi', icon: AlertOctagon },
    ],
  },
];

export function getKopkarPageMeta(path: string): PageHeaderMeta {
  switch (path) {
    case '/':
      return { title: 'Beranda Koperasi', kanji: '組合ホーム' };
    case '/orders':
      return { title: 'Pesanan Masuk & PO', kanji: '受注管理' };
    case '/sto':
      return { title: 'Stok Fisik (Etalase), Stok Online & STO', kanji: '棚卸管理' };
    case '/settings':
      return { title: 'Pengaturan Toko', kanji: '店舗設定' };
    case '/products':
      return { title: 'Manajemen Katalog & Mitra', kanji: '商品・提携管理' };
    case '/products/new':
      return { title: 'Ajukan Produk Baru', kanji: '新規商品申請' };
    case '/products/detail':
      return { title: 'Detail Produk Mitra', kanji: '商品詳細' };
    case '/supplier/samples':
      return { title: 'Jadwal & Pengujian Sampel', kanji: '実物検査' };
    case '/supplier/revisions':
      return { title: 'Log Histori & Siklus Revisi', kanji: '改訂履歴' };
    case '/admin/verification':
      return { title: 'Verifikasi & Otorisasi Anggota', kanji: '二重承認審査' };
    case '/admin/approval':
      return { title: 'Persetujuan Final Keanggotaan', kanji: '最終承認' };
    case '/admin/members':
      return { title: 'Master Data Anggota', kanji: '会員台帳' };
    case '/admin/suppliers':
      return { title: 'Monitoring & Sanksi Supplier', kanji: '業者監視' };
    case '/financial':
      return { title: 'Simulasi Simpan Pinjam', kanji: '貯蓄融資管理' };
    case '/profile':
      return { title: 'Akun & E-Card Saya', kanji: '会員証・マイページ' };
    default:
      return { title: 'Beranda Koperasi', kanji: '組合ホーム' };
  }
}
