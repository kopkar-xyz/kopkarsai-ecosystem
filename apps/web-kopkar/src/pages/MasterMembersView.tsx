import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Pencil,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { useKopkarRole } from '../app/auth/RoleContext';
import { exportToExcel } from '../lib/exportExcel';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { ConfirmActionModal } from '../components/ui/ConfirmActionModal';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';
import { ModalPortal } from '../components/ui/ModalPortal';
import { TablePagination } from '../components/ui/TablePagination';

export type MasterMemberRole = 'ANGGOTA' | 'SUPPLIER' | 'KEPALA_TOKO' | 'ADMIN_TOKO';

interface MemberMasterRecord {
  id: string;
  nik: string;
  skNumber?: string;
  fullName: string;
  department: string;
  unit: 'SAI-B' | 'SAI-T';
  whatsapp: string;
  email?: string;
  memberRole: MasterMemberRole;
  status: 'AKTIF' | 'NONAKTIF';
  skDate: string;
}

const ROLE_LABELS: Record<MasterMemberRole, string> = {
  ANGGOTA: 'Anggota',
  SUPPLIER: 'Mitra Supplier',
  KEPALA_TOKO: 'Kepala Toko',
  ADMIN_TOKO: 'Admin Toko',
};

const ROLE_BADGE_CLASSES: Record<MasterMemberRole, string> = {
  ANGGOTA: 'bg-[#EAF4EE] text-[#15803D]',
  ADMIN_TOKO: 'bg-[#165239] text-white',
  KEPALA_TOKO: 'bg-[#EFF6FF] text-[#1D4ED8]',
  SUPPLIER: 'bg-[#FEF3C7] text-[#B45309]',
};

const INITIAL_MEMBERS: MemberMasterRecord[] = [
  {
    id: 'mem-01',
    nik: 'SAI-2024-001',
    skNumber: 'SK/KOP-SAI/I/2024/001',
    fullName: 'Alexander Agung',
    department: 'Production Line B',
    unit: 'SAI-B',
    whatsapp: '0812-8890-4412',
    email: 'alexander.agung@ptsai.co.id',
    memberRole: 'ANGGOTA',
    status: 'AKTIF',
    skDate: '12 Jan 2024',
  },
  {
    id: 'mem-02',
    nik: 'SAI-ADM-002',
    skNumber: 'SK/KOP-SAI/III/2023/002',
    fullName: 'Budi Hartono',
    department: 'Operasional Toko Koperasi',
    unit: 'SAI-B',
    whatsapp: '0812-4400-8821',
    email: 'budi.hartono@kopkarsai.id',
    memberRole: 'ADMIN_TOKO',
    status: 'AKTIF',
    skDate: '04 Mar 2023',
  },
  {
    id: 'mem-03',
    nik: 'SAI-HEAD-001',
    skNumber: 'SK/KOP-SAI/I/2022/001',
    fullName: 'H. Hendra Wijaya',
    department: 'Manajemen Toko Koperasi',
    unit: 'SAI-T',
    whatsapp: '0811-2233-4455',
    email: 'hendra.wijaya@kopkarsai.id',
    memberRole: 'KEPALA_TOKO',
    status: 'AKTIF',
    skDate: '10 Jan 2022',
  },
  {
    id: 'mem-04',
    nik: 'SAI-SUP-012',
    skNumber: 'SK/MTR-SAI/VIII/2024/012',
    fullName: 'Dapur Oishi Mitra',
    department: 'Mitra UMKM Katering',
    unit: 'SAI-B',
    whatsapp: '0812-9012-7765',
    email: 'dapur.oishi@mitrasai.id',
    memberRole: 'SUPPLIER',
    status: 'AKTIF',
    skDate: '18 Agu 2024',
  },
  {
    id: 'mem-05',
    nik: 'SAI-SUP-019',
    skNumber: 'SK/MTR-SAI/V/2025/019',
    fullName: 'UMKM Berkah Rasa',
    department: 'Mitra Gorengan & Snack',
    unit: 'SAI-B',
    whatsapp: '0813-8820-1144',
    email: 'berkah.rasa@mitrasai.id',
    memberRole: 'SUPPLIER',
    status: 'AKTIF',
    skDate: '05 Mei 2025',
  },
  {
    id: 'mem-06',
    nik: 'SAI-SUP-024',
    skNumber: 'SK/MTR-SAI/VII/2025/024',
    fullName: 'Kedai Kopi Sahabat',
    department: 'Mitra Minuman',
    unit: 'SAI-T',
    whatsapp: '0815-7721-9034',
    email: 'kopi.sahabat@mitrasai.id',
    memberRole: 'SUPPLIER',
    status: 'AKTIF',
    skDate: '14 Jul 2025',
  },
  {
    id: 'mem-07',
    nik: 'SAI-2026-139',
    skNumber: 'SK/KOP-SAI/XI/2026/038',
    fullName: 'Fajar Nugroho',
    department: 'Engineering',
    unit: 'SAI-B',
    whatsapp: '0857-1182-3304',
    email: 'fajar.nugroho@ptsai.co.id',
    memberRole: 'ANGGOTA',
    status: 'AKTIF',
    skDate: '23 Nov 2026',
  },
  {
    id: 'mem-08',
    nik: 'SAI-2023-088',
    skNumber: 'SK/KOP-SAI/IX/2023/088',
    fullName: 'Ratna Sari Dewi',
    department: 'Warehouse',
    unit: 'SAI-T',
    whatsapp: '0819-3310-6502',
    email: 'ratna.sari@ptsai.co.id',
    memberRole: 'ANGGOTA',
    status: 'NONAKTIF',
    skDate: '09 Sep 2023',
  },
];

export const MasterMembersView: React.FC = () => {
  const { currentUser } = useKopkarRole();
  const isAdmin = currentUser.role === 'ADMIN_TOKO';
  const [members, setMembers] = useState<MemberMasterRecord[]>(() => {
    try {
      const raw = localStorage.getItem('kopkar_master_members_v1');
      if (!raw) return INITIAL_MEMBERS;
      const synced = JSON.parse(raw) as MemberMasterRecord[];
      return [...synced, ...INITIAL_MEMBERS];
    } catch {
      return INITIAL_MEMBERS;
    }
  });
  const [search, setSearch] = useState('');
  const [unitFilter, setUnitFilter] = useState<'ALL' | 'SAI-B' | 'SAI-T'>('ALL');
  const [roleFilter, setRoleFilter] = useState<'ALL' | MasterMemberRole>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'AKTIF' | 'NONAKTIF'>('ALL');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 8;
  const [showAddForm, setShowAddForm] = useState(false);
  const [newNik, setNewNik] = useState('');
  const [newName, setNewName] = useState('');
  const [newDept, setNewDept] = useState('');
  const [newWa, setNewWa] = useState('');
  const [newEmail, setNewEmail] = useState('');
  const [newUnit, setNewUnit] = useState<'SAI-B' | 'SAI-T'>('SAI-B');
  const [newRole, setNewRole] = useState<MasterMemberRole>('ANGGOTA');
  const [roleEditTarget, setRoleEditTarget] = useState<{
    member: MemberMasterRecord;
    nextRole: MasterMemberRole;
  } | null>(null);
  const [confirmPrompt, setConfirmPrompt] = useState<{
    title: string;
    description: string;
    confirmLabel: string;
    tone?: 'primary' | 'danger' | 'warning';
    action: () => void;
  } | null>(null);

  const filtered = members.filter((m) => {
    if (unitFilter !== 'ALL' && m.unit !== unitFilter) return false;
    if (roleFilter !== 'ALL' && m.memberRole !== roleFilter) return false;
    if (statusFilter !== 'ALL' && m.status !== statusFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.nik.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q) ||
        m.whatsapp.toLowerCase().includes(q) ||
        (m.email ?? '').toLowerCase().includes(q) ||
        m.unit.toLowerCase().includes(q) ||
        ROLE_LABELS[m.memberRole].toLowerCase().includes(q)
      );
    }
    return true;
  });

  const toggleStatus = (id: string) => {
    if (!isAdmin) return;
    const target = members.find((m) => m.id === id);
    const nextStatus = target?.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF';
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, status: nextStatus } : m)));
    if (target) {
      logAdminChange({
        scope: 'members',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Ubah Status Anggota',
        target: `${target.fullName} (${target.nik})`,
        detail: `Status diubah ke ${nextStatus}`,
      });
    }
  };

  const changeRole = (id: string, memberRole: MasterMemberRole) => {
    if (!isAdmin) return;
    const target = members.find((m) => m.id === id);
    setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, memberRole } : m)));
    if (target) {
      logAdminChange({
        scope: 'members',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Ubah Peran Anggota',
        target: `${target.fullName} (${target.nik})`,
        detail: `Peran diubah dari ${ROLE_LABELS[target.memberRole]} ke ${ROLE_LABELS[memberRole]}`,
      });
    }
  };

  const handleAddMember = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdmin || !newName.trim() || !newNik.trim()) return;
    const seq = String(members.length + 1).padStart(3, '0');
    const added: MemberMasterRecord = {
      id: `mem-${Date.now()}`,
      nik: newNik.trim(),
      skNumber: `SK/KOP-SAI/XII/2026/${seq}`,
      fullName: newName.trim(),
      department: newDept.trim() || 'Operasional Pabrik',
      unit: newUnit,
      whatsapp: newWa.trim() || '0812-0000-0000',
      email: newEmail.trim() || `${newName.trim().toLowerCase().replace(/\s+/g, '.')}@ptsai.co.id`,
      memberRole: newRole,
      status: 'AKTIF',
      skDate: '03 Des 2026',
    };
    setMembers((prev) => [added, ...prev]);
    logAdminChange({
      scope: 'members',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Aktivasi Anggota Baru',
      target: `${added.fullName} (${added.nik})`,
      detail: `${added.fullName} (${added.nik}) didaftarkan sebagai ${ROLE_LABELS[added.memberRole]} AKTIF · Unit ${added.unit}.`,
    });
    setNewNik('');
    setNewName('');
    setNewDept('');
    setNewWa('');
    setNewEmail('');
    setShowAddForm(false);
  };

  const handleExport = () => {
    exportToExcel(
      'master_data_anggota_kopkar',
      'Master Anggota',
      [
        { header: 'NIK', value: (m) => m.nik },
        { header: 'Nomor SK', value: (m) => m.skNumber ?? `SK/KOP-SAI/${m.nik}` },
        { header: 'Nama Lengkap', value: (m) => m.fullName },
        { header: 'Departemen', value: (m) => m.department },
        { header: 'Unit', value: (m) => m.unit },
        { header: 'WhatsApp', value: (m) => m.whatsapp },
        { header: 'Email', value: (m) => m.email ?? '-' },
        { header: 'Role Sistem', value: (m) => ROLE_LABELS[m.memberRole] },
        { header: 'Status', value: (m) => m.status },
        { header: 'Tanggal SK', value: (m) => m.skDate },
      ],
      filtered
    );
  };

  const aktifCount = members.filter((m) => m.status === 'AKTIF').length;
  const nonaktifCount = members.filter((m) => m.status === 'NONAKTIF').length;
  const anggotaCount = members.filter((m) => m.memberRole === 'ANGGOTA').length;
  const supplierCount = members.filter((m) => m.memberRole === 'SUPPLIER').length;
  const picCount = members.filter(
    (m) => m.memberRole === 'ADMIN_TOKO' || m.memberRole === 'KEPALA_TOKO'
  ).length;

  return (
    <div className="space-y-4 sm:space-y-5 animate-fadeIn select-none">
      {/* 1. 4 Kartu KPI Ringkasan */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 items-stretch">
        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Total Terdaftar</div>
            <div className="text-[19px] sm:text-[26px] font-normal text-[#18221D] tabular-nums leading-tight mt-1">
              {members.length} Akun
            </div>
            <div className="hidden sm:block text-[11.5px] font-normal text-[#15803D] mt-1 tabular-nums">
              {aktifCount} aktif · {nonaktifCount} nonaktif
            </div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
            <Users className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Anggota Karyawan</div>
            <div className="text-[19px] sm:text-[26px] font-normal text-[#165239] tabular-nums leading-tight mt-1">
              {anggotaCount} Orang
            </div>
            <div className="hidden sm:block text-[11.5px] font-normal text-[#7A867E] mt-1">Akses diskon anggota &amp; SinJam</div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center shrink-0">
            <UserCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Mitra Supplier</div>
            <div className="text-[19px] sm:text-[26px] font-normal text-[#B45309] tabular-nums leading-tight mt-1">
              {supplierCount} Mitra
            </div>
            <div className="hidden sm:block text-[11.5px] font-normal text-[#7A867E] mt-1">
              Pengajuan produk, kurasi &amp; SinJam
            </div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#FEF3C7]/75 text-[#B45309] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-[#EAE4D3] p-3.5 sm:p-5 flex items-center justify-between gap-2.5 shadow-2xs">
          <div className="min-w-0">
            <div className="text-[11px] sm:text-[12px] font-normal text-[#526058] truncate">Admin &amp; Kepala Toko</div>
            <div className="text-[19px] sm:text-[26px] font-normal text-[#1D4ED8] tabular-nums leading-tight mt-1">
              {picCount} PIC
            </div>
            <div className="hidden sm:block text-[11.5px] font-normal text-[#7A867E] mt-1">
              Admin editor · Kepala monitoring
            </div>
          </div>
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-xl bg-[#EFF6FF] text-[#1D4ED8] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5" />
          </div>
        </div>
      </div>

      {/* 2. Form Tambah Anggota (Admin Toko) */}
      {isAdmin && showAddForm && (
        <form
          onSubmit={handleAddMember}
          className="bg-white rounded-2xl border border-[#EAE4D3] p-4 sm:p-5 space-y-3 text-[12px] shadow-2xs"
        >
          <div className="flex items-center justify-between">
            <span className="text-[13px] font-medium text-[#18221D]">
              Tambah Data Anggota Terverifikasi (SK Koperasi)
            </span>
            <span className="text-[11px] text-[#7A867E]">
              Registrasi publik melalui alur verifikasi &amp; otorisasi berjenjang (Admin Toko · Monitor: Kepala Toko)
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newNik}
              onChange={(e) => setNewNik(e.target.value)}
              placeholder="NIK (cth: SAI-2026-150)"
              className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] focus:outline-none focus:border-[#165239]"
            />
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Nama Lengkap"
              className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] focus:outline-none focus:border-[#165239]"
            />
            <input
              type="text"
              value={newDept}
              onChange={(e) => setNewDept(e.target.value)}
              placeholder="Departemen / Unit Kerja"
              className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] focus:outline-none focus:border-[#165239]"
            />
            <input
              type="text"
              value={newWa}
              onChange={(e) => setNewWa(e.target.value)}
              placeholder="No. WhatsApp"
              className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] focus:outline-none focus:border-[#165239]"
            />
            <input
              type="email"
              value={newEmail}
              onChange={(e) => setNewEmail(e.target.value)}
              placeholder="Email Perusahaan (opsional)"
              className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] focus:outline-none focus:border-[#165239]"
            />
            <select
              value={newUnit}
              onChange={(e) => setNewUnit(e.target.value as 'SAI-B' | 'SAI-T')}
              className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] focus:outline-none focus:border-[#165239]"
            >
              <option value="SAI-B">Unit SAI-B</option>
              <option value="SAI-T">Unit SAI-T</option>
            </select>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as MasterMemberRole)}
              className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] focus:outline-none focus:border-[#165239]"
            >
              <option value="ANGGOTA">Anggota</option>
              <option value="SUPPLIER">Mitra Supplier</option>
              <option value="KEPALA_TOKO">Kepala Toko</option>
              <option value="ADMIN_TOKO">Admin Toko</option>
            </select>
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white font-medium cursor-pointer"
            >
              Simpan Anggota
            </button>
          </div>
        </form>
      )}

      {/* 3. Kartu Gabungan Header + Filter + Tabel Master Anggota */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] shadow-xs overflow-hidden">
        <div className="px-4 py-4 sm:px-6 space-y-4 border-b border-[#F0EBDC]">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[16px] sm:text-[17.5px] font-medium text-[#18221D]">
                Master Data Anggota &amp; Hak Akses Role
              </h2>
              <p className="text-[12px] font-normal text-[#7A867E] mt-0.5">
                Direktori induk karyawan Anggota, Mitra Supplier, Admin Toko, dan Kepala Toko KOPKARSAI
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleExport}
                className="h-9 px-3.5 rounded-xl border border-[#EAE4D3] bg-white hover:bg-[#FAF7EE] text-[#18221D] text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-[#165239]" />
                <span>Export Excel</span>
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => setShowAddForm((v) => !v)}
                  className="h-9 px-4 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Tambah Anggota</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center p-1 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3] max-w-full overflow-x-auto">
              {(['ALL', 'ANGGOTA', 'SUPPLIER', 'ADMIN_TOKO', 'KEPALA_TOKO'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    roleFilter === r
                      ? 'bg-[#165239] text-white shadow-2xs'
                      : 'text-[#526058] hover:text-[#18221D]'
                  }`}
                >
                  {r === 'ALL' ? 'Semua' : ROLE_LABELS[r]}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'ALL' | 'AKTIF' | 'NONAKTIF')}
                aria-label="Filter Status"
                className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[12px] text-[#18221D] focus:outline-none focus:border-[#165239] cursor-pointer"
              >
                <option value="ALL">Semua Status</option>
                <option value="AKTIF">AKTIF</option>
                <option value="NONAKTIF">NONAKTIF</option>
              </select>

              <select
                value={unitFilter}
                onChange={(e) => setUnitFilter(e.target.value as 'ALL' | 'SAI-B' | 'SAI-T')}
                aria-label="Filter Unit"
                className="h-9 px-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[12px] text-[#18221D] focus:outline-none focus:border-[#165239] cursor-pointer"
              >
                <option value="ALL">Semua Unit</option>
                <option value="SAI-B">SAI-B</option>
                <option value="SAI-T">SAI-T</option>
              </select>

              <div className="relative flex-1 sm:w-60">
                <Search className="w-4 h-4 text-[#7A867E] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Cari NIK, nama, unit, atau WA..."
                  className="w-full h-9 pl-9 pr-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] text-[12px] text-[#18221D] placeholder:text-[#8A948E] focus:outline-none focus:border-[#165239]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Mobile Compact Cards (< md) */}
        <div className="md:hidden divide-y divide-[#F0EBDC]">
          {filtered.length === 0 ? (
            <div className="p-6 text-center text-[12.5px] text-[#7A867E]">
              Tidak ada data anggota yang cocok.
            </div>
          ) : (
            filtered.map((m) => (
              <div key={m.id} className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[13.5px] font-medium text-[#18221D] truncate">
                      {m.fullName}
                    </div>
                    <div className="text-[11.5px] text-[#7A867E] mt-0.5 tabular-nums">
                      {m.nik} · {m.unit}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium ${
                        ROLE_BADGE_CLASSES[m.memberRole]
                      }`}
                    >
                      {ROLE_LABELS[m.memberRole]}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium ${
                        m.status === 'AKTIF'
                          ? 'bg-[#EAF4EE] text-[#15803D]'
                          : 'bg-[#FEF2F2] text-[#B91C1C]'
                      }`}
                    >
                      {m.status}
                    </span>
                  </div>
                </div>
                {isAdmin && (
                  <div className="flex items-center justify-end gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => setRoleEditTarget({ member: m, nextRole: m.memberRole })}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#EAE4D3] bg-[#FAF8F2] text-[11px] font-medium text-[#18221D] cursor-pointer"
                    >
                      <Pencil className="w-3 h-3 text-[#7A867E]" />
                      <span>Ubah Role</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmPrompt({
                          title:
                            m.status === 'AKTIF'
                              ? `Nonaktifkan ${m.fullName}?`
                              : `Aktifkan ${m.fullName}?`,
                          description: `Status akun ${m.fullName} (${m.nik}) akan diubah menjadi ${
                            m.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF'
                          } (data historis tetap tersimpan).`,
                          confirmLabel: m.status === 'AKTIF' ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
                          tone: m.status === 'AKTIF' ? 'danger' : 'primary',
                          action: () => toggleStatus(m.id),
                        })
                      }
                      className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer ${
                        m.status === 'AKTIF'
                          ? 'border-[#FCA5A5] bg-white text-[#B91C1C]'
                          : 'border-[#B7DFC7] bg-[#EAF4EE] text-[#15803D]'
                      }`}
                    >
                      {m.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan'}
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        {/* Desktop Table (>= md) */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-[12.5px]">
            <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[11.5px] text-[#7A867E]">
              <tr>
                <th className="py-3 px-4 font-medium">NIK &amp; SK</th>
                <th className="py-3 px-4 font-medium">Nama &amp; Unit Kerja</th>
                <th className="py-3 px-4 font-medium">Kontak (WA / Email)</th>
                <th className="py-3 px-4 font-medium">Role Sistem</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBDC]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 px-4 text-center text-[12.5px] text-[#7A867E]">
                    Tidak ada data anggota yang cocok dengan filter atau pencarian.
                  </td>
                </tr>
              ) : (
                filtered
                  .slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)
                  .map((m) => (
                  <tr key={m.id} className="hover:bg-[#FAF8F2]/60 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#18221D] tabular-nums">{m.nik}</div>
                      <div className="font-mono text-[10.5px] text-[#7A867E] mt-0.5">
                        {m.skNumber ?? `SK/KOP-SAI/${m.nik}`}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-medium text-[#18221D]">{m.fullName}</div>
                      <div className="text-[11.5px] text-[#7A867E] mt-0.5">
                        {m.department} · <span className="font-medium text-[#165239]">{m.unit}</span> · Sejak {m.skDate}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="text-[#18221D] tabular-nums font-medium">{m.whatsapp}</div>
                      <div className="text-[11px] text-[#7A867E] mt-0.5">
                        {m.email ?? `${m.nik.toLowerCase()}@kopkarsai.id`}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap ${
                          ROLE_BADGE_CLASSES[m.memberRole]
                        }`}
                      >
                        {ROLE_LABELS[m.memberRole]}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-md text-[10.5px] font-medium ${
                          m.status === 'AKTIF'
                            ? 'bg-[#EAF4EE] text-[#15803D]'
                            : 'bg-[#FEF2F2] text-[#B91C1C]'
                        }`}
                      >
                        {m.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {isAdmin ? (
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() =>
                              setRoleEditTarget({ member: m, nextRole: m.memberRole })
                            }
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#F3EFE2] text-[11px] font-medium text-[#18221D] cursor-pointer whitespace-nowrap"
                          >
                            <Pencil className="w-3 h-3 text-[#7A867E]" />
                            <span>Ubah Role</span>
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              setConfirmPrompt({
                                title:
                                  m.status === 'AKTIF'
                                    ? `Nonaktifkan ${m.fullName}?`
                                    : `Aktifkan ${m.fullName}?`,
                                description: `Status akun ${m.fullName} (${m.nik}) akan diubah menjadi ${
                                  m.status === 'AKTIF' ? 'NONAKTIF' : 'AKTIF'
                                } (data historis tetap tersimpan).`,
                                confirmLabel:
                                  m.status === 'AKTIF' ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
                                tone: m.status === 'AKTIF' ? 'danger' : 'primary',
                                action: () => toggleStatus(m.id),
                              })
                            }
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium cursor-pointer whitespace-nowrap ${
                              m.status === 'AKTIF'
                                ? 'border-[#FCA5A5] bg-white hover:bg-[#FEF2F2] text-[#B91C1C]'
                                : 'border-[#B7DFC7] bg-[#EAF4EE] hover:bg-[#DCECE2] text-[#15803D]'
                            }`}
                          >
                            {m.status === 'AKTIF' ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                        </div>
                      ) : (
                        <span className="text-[11px] text-[#7A867E]">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <TablePagination
          totalItems={filtered.length}
          page={page}
          pageSize={PAGE_SIZE}
          onPageChange={setPage}
          itemLabel="anggota"
        />
      </div>

      {/* Modal Ubah Role (Admin Toko) */}
      {roleEditTarget && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 bg-black/35 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-[#EAE4D3] w-full max-w-md p-5 space-y-4 shadow-xl">
            <div>
              <h3 className="text-[15px] font-medium text-[#18221D]">
                Ubah Hak Akses Role — {roleEditTarget.member.fullName}
              </h3>
              <p className="text-[12px] text-[#7A867E] mt-0.5">
                NIK {roleEditTarget.member.nik} · Unit {roleEditTarget.member.unit}
              </p>
            </div>
            <div className="space-y-2">
              {(['ANGGOTA', 'SUPPLIER', 'ADMIN_TOKO', 'KEPALA_TOKO'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() =>
                    setRoleEditTarget((prev) => (prev ? { ...prev, nextRole: r } : null))
                  }
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-[12.5px] font-medium flex items-center justify-between cursor-pointer ${
                    roleEditTarget.nextRole === r
                      ? 'bg-[#EAF4EE] border-[#165239] text-[#165239]'
                      : 'bg-[#FAF8F2] border-[#EAE4D3] text-[#18221D] hover:bg-[#F3EFE2]'
                  }`}
                >
                  <span>{ROLE_LABELS[r]}</span>
                  {roleEditTarget.nextRole === r && <CheckCircle2 className="w-4 h-4" />}
                </button>
              ))}
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-[#F0EBDC]">
              <button
                type="button"
                onClick={() => setRoleEditTarget(null)}
                className="px-3.5 py-1.5 rounded-xl border border-[#EAE4D3] text-[12px] font-medium text-[#526058] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => {
                  if (roleEditTarget.nextRole !== roleEditTarget.member.memberRole) {
                    changeRole(roleEditTarget.member.id, roleEditTarget.nextRole);
                  }
                  setRoleEditTarget(null);
                }}
                className="px-4 py-1.5 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white text-[12px] font-medium cursor-pointer"
              >
                Simpan Role
              </button>
            </div>
          </div>
          </div>
        </ModalPortal>
      )}

      <ConfirmActionModal
        isOpen={Boolean(confirmPrompt)}
        title={confirmPrompt?.title ?? ''}
        description={confirmPrompt?.description ?? ''}
        confirmLabel={confirmPrompt?.confirmLabel}
        tone={confirmPrompt?.tone}
        onConfirm={() => {
          confirmPrompt?.action();
          setConfirmPrompt(null);
        }}
        onCancel={() => setConfirmPrompt(null)}
      />

      <PageChangeLogCard scope="members" title="Log Perubahan Master Data Anggota" />
    </div>
  );
};
