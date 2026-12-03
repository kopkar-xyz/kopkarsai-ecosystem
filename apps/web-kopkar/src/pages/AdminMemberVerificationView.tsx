import React, { useState } from 'react';
import { Award, UserCheck } from 'lucide-react';
import { useKopkarRole } from '../app/auth/RoleContext';
import { MemberVerificationKpiCards } from '../features/admin/components/MemberVerificationKpiCards';
import { HeadApprovalKpiCards } from '../features/admin/components/HeadApprovalKpiCards';
import { INITIAL_EXECUTIVE_APPROVALS } from '../features/admin/data/adminMockData';
import {
  MemberCandidateList,
  type MemberFilterTab,
} from '../features/admin/components/MemberCandidateList';
import { MemberCandidateInspector } from '../features/admin/components/MemberCandidateInspector';
import { MemberKtpZoomModal } from '../features/admin/components/MemberKtpZoomModal';
import { INITIAL_PENDING_MEMBERS } from '../features/admin/data/adminMockData';
import type { PendingMember } from '../types/kopkarAdmin';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { HeadApprovalView } from './HeadApprovalView';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';
import { exportToExcel } from '../lib/exportExcel';

interface AdminMemberVerificationViewProps {
  initialStage?: 'admin' | 'head';
}

export const AdminMemberVerificationView: React.FC<AdminMemberVerificationViewProps> = ({
  initialStage,
}) => {
  const { currentUser } = useKopkarRole();
  const isHeadRole = currentUser.role === 'KEPALA_KOPERASI';
  const [stageTab, setStageTab] = useState<'admin' | 'head'>(
    initialStage ?? (isHeadRole ? 'head' : 'admin')
  );
  const [members, setMembers] = useState<PendingMember[]>(() => {
    try {
      const raw = localStorage.getItem('kopkar_member_registrations_v1');
      if (!raw) return INITIAL_PENDING_MEMBERS;
      const regs = JSON.parse(raw) as Array<{
        id: string;
        nik: string;
        fullName: string;
        department: string;
        unit: 'SAI-B' | 'SAI-T';
        whatsapp: string;
        email?: string;
        stageStatus: PendingMember['stageStatus'];
        status: PendingMember['status'];
        submittedAt?: string;
      }>;
      const mapped: PendingMember[] = regs.map((r) => ({
        id: r.id,
        nik: r.nik,
        fullName: r.fullName,
        department: r.department,
        unit: r.unit,
        whatsapp: r.whatsapp,
        phone: r.whatsapp,
        email: r.email || `${r.nik.toLowerCase()}@sai.co.id`,
        payrollConsent: true,
        idVerified: false,
        ktpImage: '/images/ktp-placeholder.jpg',
        submittedAt: r.submittedAt ?? 'Hari Ini',
        stageStatus: r.stageStatus ?? 'PENDING_ADMIN_VERIFICATION',
        status: r.status ?? 'Menunggu',
      }));
      return [...mapped, ...INITIAL_PENDING_MEMBERS];
    } catch {
      return INITIAL_PENDING_MEMBERS;
    }
  });
  const [filter, setFilter] = useState<MemberFilterTab>('Semua');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeDrawerMember, setActiveDrawerMember] = useState<PendingMember | null>(null);
  const [zoomKtpMember, setZoomKtpMember] = useState<PendingMember | null>(null);

  const pendingCount = members.filter((m) => m.status === 'Menunggu').length;
  const headWaitCount = members.filter(
    (m) => m.stageStatus === 'PENDING_HEAD_APPROVAL'
  ).length;
  const activeCount = members.filter((m) => m.stageStatus === 'ACTIVE_MEMBER').length;

  const filtered = members.filter((m) => {
    if (filter === 'Menunggu' && m.status !== 'Menunggu') return false;
    if (filter === 'Lolos' && m.status !== 'Disetujui') return false;
    if (filter === 'Ditolak' && m.status !== 'Ditolak') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        m.fullName.toLowerCase().includes(q) ||
        m.nik.toLowerCase().includes(q) ||
        m.department.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleVerify = (id: string) => {
    const target = members.find((m) => m.id === id);
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              stageStatus: 'PENDING_HEAD_APPROVAL',
              status: 'Disetujui',
              verifiedByAdmin: `${currentUser.roleLabel} (${currentUser.name})`,
              verifiedAt: 'Hari Ini',
            }
          : m
      )
    );
    if (target) {
      logAdminChange({
        scope: 'verification',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Verifikasi Berkas Anggota',
        target: `${target.fullName} (${target.nik})`,
        detail: 'Berkas KTP & NIK lolos verifikasi Admin Toko',
      });
    }
  };

  const handleReject = (id: string, reason: string) => {
    const target = members.find((m) => m.id === id);
    setMembers((prev) =>
      prev.map((m) =>
        m.id === id
          ? {
              ...m,
              stageStatus: 'REJECTED',
              status: 'Ditolak',
              rejectionReason: reason,
            }
          : m
      )
    );
    if (target) {
      logAdminChange({
        scope: 'verification',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Tolak Berkas Anggota',
        target: `${target.fullName} (${target.nik})`,
        detail: `Alasan: ${reason}`,
      });
    }
  };

  const handleExportExcel = () => {
    exportToExcel(
      'antrean_verifikasi_anggota_kopkar',
      'Verifikasi Anggota',
      [
        { header: 'NIK', value: (m) => m.nik },
        { header: 'Nama Lengkap', value: (m) => m.fullName },
        { header: 'Unit / Departemen', value: (m) => m.department },
        { header: 'Unit Pabrik', value: (m) => m.unit ?? 'SAI-B' },
        { header: 'Tanggal Masuk', value: (m) => m.submittedAt },
        { header: 'Status', value: (m) => m.status },
      ],
      filtered
    );
  };

  const headPendingDecisionCount = INITIAL_EXECUTIVE_APPROVALS.filter(
    (a) => a.status === 'Menunggu'
  ).length;
  const headMemberPendingCount = INITIAL_EXECUTIVE_APPROVALS.filter(
    (a) => a.category === 'Otorisasi Anggota' && a.status === 'Menunggu'
  ).length;

  return (
    <div className="space-y-5 animate-fadeIn select-none">
      {/* 1. 3 Kartu KPI Ringkasan (1 baris saja di atas tab) */}
      {stageTab === 'head' ? (
        <HeadApprovalKpiCards
          pendingCount={headPendingDecisionCount}
          memberPendingCount={headMemberPendingCount}
          totalLicensedMembers={141}
        />
      ) : (
        <MemberVerificationKpiCards
          pendingCount={pendingCount}
          headWaitCount={headWaitCount}
          activeCount={activeCount}
        />
      )}

      {/* 2. Sub-Tab Dual-Approval (KK-DEC-001) */}
      <div className="bg-white rounded-2xl border border-[#EAE4D3] p-2.5 sm:px-4 flex flex-wrap items-center justify-between gap-3 shadow-2xs">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#FAF7EE] border border-[#EAE4D3]">
          <button
            type="button"
            onClick={() => setStageTab('admin')}
            className={`px-3.5 py-1.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-medium transition-colors cursor-pointer ${
              stageTab === 'admin'
                ? 'bg-[#165239] text-white shadow-2xs'
                : 'text-[#526058] hover:text-[#18221D]'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5" />
            <span>1. Verifikasi Anggota</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-medium tabular-nums ${
                stageTab === 'admin'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              {pendingCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setStageTab('head')}
            className={`px-3.5 py-1.5 rounded-lg inline-flex items-center gap-2 text-[12.5px] font-medium transition-colors cursor-pointer ${
              stageTab === 'head'
                ? 'bg-[#165239] text-white shadow-2xs'
                : 'text-[#526058] hover:text-[#18221D]'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>2. Otorisasi &amp; Aktivasi Akun</span>
            <span
              className={`px-1.5 py-0.5 rounded-md text-[10.5px] font-medium tabular-nums ${
                stageTab === 'head'
                  ? 'bg-white/20 text-white'
                  : 'bg-[#EFF6FF] text-[#1D4ED8]'
              }`}
            >
              {headWaitCount}
            </span>
          </button>
        </div>

        <span className="hidden sm:inline-flex px-2.5 py-1 rounded-lg bg-[#FAF8F2] border border-[#EAE4D3] text-[11px] font-medium text-[#526058]">
          Alur Verifikasi &amp; Otorisasi · Admin Toko (Monitor: Kepala Toko)
        </span>
      </div>

      {stageTab === 'head' ? (
        <HeadApprovalView hideKpi />
      ) : (
        <>
          <MemberCandidateList
            members={filtered}
            totalCount={members.length}
            pendingCount={pendingCount}
            searchQuery={searchQuery}
            filter={filter}
            isReadOnly={isHeadRole}
            onSearchChange={setSearchQuery}
            onFilterChange={setFilter}
            onExportExcel={handleExportExcel}
            onOpenDrawer={setActiveDrawerMember}
          />

          <PageChangeLogCard
            scope="verification"
            title="Log Perubahan Admin — Verifikasi & Otorisasi"
          />
        </>
      )}

      <MemberCandidateInspector
        member={activeDrawerMember}
        isReadOnly={isHeadRole}
        onClose={() => setActiveDrawerMember(null)}
        onVerify={handleVerify}
        onReject={handleReject}
        onOpenKtpZoom={(m) => setZoomKtpMember(m)}
      />

      {zoomKtpMember && (
        <MemberKtpZoomModal
          member={zoomKtpMember}
          onClose={() => setZoomKtpMember(null)}
        />
      )}
    </div>
  );
};
