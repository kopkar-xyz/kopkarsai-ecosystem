import React, { useState } from 'react';
import { useKopkarRole } from '../app/auth/RoleContext';
import { HeadApprovalKpiCards } from '../features/admin/components/HeadApprovalKpiCards';
import {
  HeadApprovalDecisionGrid,
  type HeadApprovalFilterTab,
} from '../features/admin/components/HeadApprovalDecisionGrid';
import { HeadApprovalSkModal } from '../features/admin/components/HeadApprovalSkModal';
import { INITIAL_EXECUTIVE_APPROVALS } from '../features/admin/data/adminMockData';
import type { ExecutiveApproval } from '../types/kopkarAdmin';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';
import { ModalPortal } from '../components/ui/ModalPortal';

interface HeadApprovalViewProps {
  hideKpi?: boolean;
}

export const HeadApprovalView: React.FC<HeadApprovalViewProps> = ({ hideKpi = false }) => {
  const { currentUser } = useKopkarRole();
  const isReadOnly = currentUser.role !== 'ADMIN_TOKO';
  const [approvals, setApprovals] = useState<ExecutiveApproval[]>(INITIAL_EXECUTIVE_APPROVALS);
  const [activeDrawerItem, setActiveDrawerItem] = useState<ExecutiveApproval | null>(null);
  const [confirmApproveItem, setConfirmApproveItem] = useState<ExecutiveApproval | null>(null);
  const [activeTab, setActiveTab] = useState<HeadApprovalFilterTab>('Semua');

  const pendingCount = approvals.filter((a) => a.status === 'Menunggu').length;
  const memberPendingCount = approvals.filter(
    (a) => a.category === 'Otorisasi Anggota' && a.status === 'Menunggu'
  ).length;
  const totalLicensedMembers =
    141 +
    approvals.filter((a) => a.category === 'Otorisasi Anggota' && a.status === 'Disetujui').length;

  const filteredApprovals = approvals.filter((a) => {
    if (activeTab === 'Menunggu') return a.status === 'Menunggu';
    if (activeTab === 'Disetujui') return a.status === 'Disetujui';
    return true;
  });

  const handleApprove = (app: ExecutiveApproval) => {
    if (isReadOnly) return;
    const generatedSk = app.skNumber ?? `SK/KOP-SAI/XI/2026/041`;
    setApprovals((prev) =>
      prev.map((a) => (a.id === app.id ? { ...a, status: 'Disetujui', skNumber: generatedSk } : a))
    );
    if (app.category === 'Otorisasi Anggota') {
      try {
        const raw = localStorage.getItem('kopkar_master_members_v1');
        const list = raw ? (JSON.parse(raw) as Array<{ id: string; [key: string]: unknown }>) : [];
        if (!list.some((m) => m.id === app.id)) {
          list.unshift({
            id: app.id,
            nik: `SAI-${Date.now().toString().slice(-6)}`,
            fullName: app.requester,
            department: 'Anggota Baru (SK Resmi)',
            unit: 'SAI-B',
            whatsapp: '0812-0000-0000',
            memberRole: 'ANGGOTA',
            status: 'AKTIF',
            skDate: new Date().toLocaleDateString('id-ID'),
          });
          localStorage.setItem('kopkar_master_members_v1', JSON.stringify(list));
        }
      } catch {
        // ignore storage errors
      }
    }
    logAdminChange({
      scope: 'approval',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Setujui & Sahkan',
      target: `${app.id} — ${app.title}`,
      detail: `Pengajuan oleh ${app.requester} disetujui & disahkan`,
    });
    setActiveDrawerItem(null);
    setConfirmApproveItem(null);
  };

  const handleReject = (id: string) => {
    if (isReadOnly) return;
    const target = approvals.find((a) => a.id === id);
    setApprovals((prev) =>
      prev.map((a) => (a.id === id ? { ...a, status: 'Dikembalikan' } : a))
    );
    if (target) {
      logAdminChange({
        scope: 'approval',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Kembalikan Pengajuan',
        target: `${target.id} — ${target.title}`,
        detail: `Status diubah menjadi Dikembalikan`,
      });
    }
  };

  return (
    <div className="space-y-5 animate-fadeIn select-none">
      {!hideKpi && (
        <HeadApprovalKpiCards
          pendingCount={pendingCount}
          memberPendingCount={memberPendingCount}
          totalLicensedMembers={totalLicensedMembers}
        />
      )}

      <HeadApprovalDecisionGrid
        approvals={filteredApprovals}
        totalCount={approvals.length}
        activeTab={activeTab}
        isReadOnly={isReadOnly}
        onTabChange={setActiveTab}
        onOpenDrawer={setActiveDrawerItem}
        onRequestApprove={(app) => {
          if (!isReadOnly) setConfirmApproveItem(app);
        }}
      />

      <HeadApprovalSkModal
        approval={activeDrawerItem}
        isReadOnly={isReadOnly}
        onClose={() => setActiveDrawerItem(null)}
        onConfirmApprove={handleApprove}
        onReject={handleReject}
      />

      {confirmApproveItem && !isReadOnly && (
        <ModalPortal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-2xl bg-white border border-[#EAE4D3] p-5 shadow-xl space-y-4">
            <div>
              <span className="text-[11px] font-medium uppercase tracking-wider text-[#165239]">
                Konfirmasi Otorisasi Admin Toko
              </span>
              <h3 className="text-[17px] font-medium text-[#18221D] mt-1">
                Setujui &amp; Sahkan Pengajuan?
              </h3>
              <p className="text-[13px] text-[#526058] mt-1.5 leading-relaxed">
                Anda akan menyetujui dan mengesahkan{' '}
                <strong className="text-[#18221D]">{confirmApproveItem.title}</strong> ({confirmApproveItem.requester}).
              </p>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F0EBDC]">
              <button
                type="button"
                onClick={() => setConfirmApproveItem(null)}
                className="px-4 py-2 rounded-xl border border-[#EAE4D3] bg-[#FAF7EE] hover:bg-[#F3EFE2] text-[12.5px] font-medium text-[#526058] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => handleApprove(confirmApproveItem)}
                className="px-4 py-2 rounded-xl bg-[#165239] hover:bg-[#12422E] text-white text-[12.5px] font-medium cursor-pointer"
              >
                Ya, Setujui &amp; Sahkan
              </button>
            </div>
          </div>
          </div>
        </ModalPortal>
      )}

      <PageChangeLogCard
        scope="approval"
        title="Log Perubahan Admin — Otorisasi & Persetujuan"
      />
    </div>
  );
};
