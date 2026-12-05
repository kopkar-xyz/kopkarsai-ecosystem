import React, { useState } from 'react';
import { useKopkarRole } from '../app/auth/RoleContext';
import { ComplianceKpiCards } from '../features/admin/components/ComplianceKpiCards';
import { ComplianceRecordForm } from '../features/admin/components/ComplianceRecordForm';
import { ComplianceRecordList } from '../features/admin/components/ComplianceRecordList';
import { ComplianceSanctionPanel } from '../features/admin/components/ComplianceSanctionPanel';
import { INITIAL_COMPLIANCE } from '../features/admin/data/adminMockData';
import type { ComplianceRecord } from '../types/kopkarAdmin';
import { logAdminChange } from '../features/audit/data/adminChangeLog';
import { ConfirmActionModal } from '../components/ui/ConfirmActionModal';
import { PageChangeLogCard } from '../features/audit/components/PageChangeLogCard';
import { exportToExcel } from '../lib/exportExcel';
import { CATALOG_PRODUCTS } from '../features/products/data/catalogProductsData';
import {
  loadCustomCatalogProducts,
  saveProductSanctionBlock,
  saveProductStatus,
} from '../features/products/data/productStatusStore';

function loadBuyerDefectReports(): ComplianceRecord[] {
  try {
    const raw = localStorage.getItem('kopkar_defect_reports_v1');
    if (!raw) return [];
    const list = JSON.parse(raw) as Array<{
      id: string;
      invoiceNumber: string;
      productName: string;
      category: string;
      description: string;
      createdAt: string;
    }>;
    return list.map((d) => ({
      id: d.id,
      ticketId: d.id,
      entityName: 'Mitra Supplier Terkait',
      entityType: 'Mitra Supplier',
      departmentOrUnit: `Invoice ${d.invoiceNumber}`,
      productName: d.productName,
      defectType: `${d.category} — ${d.description}`,
      issue: `${d.category}: ${d.description}`,
      severity: 'Teguran 1',
      slaScore: 78,
      date: d.createdAt,
    }));
  } catch {
    return [];
  }
}

export const SupplierMonitoringView: React.FC = () => {
  const { currentUser } = useKopkarRole();
  const canEdit = currentUser.role === 'ADMIN_TOKO';
  const isSupplier = currentUser.role === 'SUPPLIER';
  const [records, setRecords] = useState<ComplianceRecord[]>(() => [
    ...loadBuyerDefectReports(),
    ...INITIAL_COMPLIANCE,
  ]);
  const [activeTab, setActiveTab] = useState<'defect' | 'inactivity'>('defect');
  const [selectedId, setSelectedId] = useState<string>(INITIAL_COMPLIANCE[0]?.id ?? '');
  const [showForm, setShowForm] = useState(false);
  const [fixPlanNote, setFixPlanNote] = useState('');
  const [acceptedFixIds, setAcceptedFixIds] = useState<Record<string, string>>({});
  const [pendingSanction, setPendingSanction] = useState<{ id: string; severity: ComplianceRecord['severity']; entityName: string } | null>(null);

  const defectRecords = records.filter((r) => !r.inactiveDays);
  const inactivityRecords = records.filter((r) => typeof r.inactiveDays === 'number');

  const displayedRecords = activeTab === 'defect' ? defectRecords : inactivityRecords;
  const activeRecord = records.find((r) => r.id === selectedId) ?? displayedRecords[0] ?? records[0];

  const blacklistSupplier = (supplierName: string) => {
    try {
      const key = 'kopkar_blacklisted_suppliers_v1';
      const raw = localStorage.getItem(key);
      const list = raw ? (JSON.parse(raw) as string[]) : [];
      if (!list.some((s) => s.toLowerCase() === supplierName.toLowerCase())) {
        list.push(supplierName);
        localStorage.setItem(key, JSON.stringify(list));
      }
    } catch {
      // ignore storage error
    }
    const allCatalog = [...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS];
    allCatalog
      .filter((p) => (p.supplier || '').toLowerCase() === supplierName.toLowerCase())
      .forEach((p) => {
        saveProductStatus(p.id, 'NONAKTIF');
        saveProductSanctionBlock(p.id, {
          type: 'BLACKLIST_SUPPLIER',
          reason: `Supplier ${supplierName} masuk daftar blacklist`,
          decidedAt: new Date().toLocaleDateString('id-ID'),
        });
      });
  };

  const handleCreateRecord = (
    entityName: string,
    productName: string,
    issue: string,
    severity: ComplianceRecord['severity']
  ) => {
    const newRecord: ComplianceRecord = {
      id: `MON-${Date.now()}`,
      ticketId: `DEF-2026-${Math.floor(100 + Math.random() * 900)}`,
      entityName,
      entityType: 'Mitra Supplier',
      departmentOrUnit: 'Gerai Koperasi',
      productName,
      defectType: issue,
      issue,
      severity,
      slaScore: severity === 'Suspend' ? 40 : 85,
      date: new Date().toLocaleDateString('id-ID'),
    };
    setRecords((prev) => [newRecord, ...prev]);
    setSelectedId(newRecord.id);
    setShowForm(false);
    if (severity === 'Suspend') {
      blacklistSupplier(entityName);
    }
    logAdminChange({
      scope: 'suppliers',
      actorName: currentUser.name,
      actorRole: currentUser.roleLabel,
      action: 'Catat Temuan Mitra',
      target: `${entityName} · ${productName}`,
      detail: `${severity} — ${issue}`,
    });
  };

  const handleApplySanction = (id: string, severity: ComplianceRecord['severity']) => {
    const target = records.find((r) => r.id === id);
    setRecords((prev) =>
      prev.map((r) => (r.id === id ? { ...r, severity } : r))
    );
    if (target) {
      if (
        severity === 'Skorsing 7-30 Hari' ||
        severity === 'Blacklist Produk' ||
        severity === 'Suspend'
      ) {
        const allCatalog = [...loadCustomCatalogProducts(), ...CATALOG_PRODUCTS];
        const affected = allCatalog.filter((p) => {
          if (severity === 'Suspend') {
            return (p.supplier || '').toLowerCase() === target.entityName.toLowerCase();
          }
          return (
            target.productName &&
            p.name.toLowerCase() === target.productName.toLowerCase()
          );
        });
        const blockType =
          severity === 'Skorsing 7-30 Hari'
            ? 'CUTI'
            : severity === 'Suspend'
              ? 'BLACKLIST_SUPPLIER'
              : 'BLACKLIST_PRODUK';
        if (severity === 'Suspend') {
          blacklistSupplier(target.entityName);
        }
        affected.forEach((p) => {
          saveProductStatus(p.id, 'NONAKTIF');
          saveProductSanctionBlock(p.id, {
            type: blockType,
            reason: target.defectType ?? target.issue,
            decidedAt: new Date().toLocaleDateString('id-ID'),
          });
        });
      }
      logAdminChange({
        scope: 'suppliers',
        actorName: currentUser.name,
        actorRole: currentUser.roleLabel,
        action: 'Ubah Sanksi Kepatuhan',
        target: target.entityName,
        detail: `Tiket ${target.ticketId} diubah status menjadi ${severity}`,
      });
    }
  };

  const handleExportExcel = () => {
    exportToExcel(
      'monitoring_sanksi_mitra_kopkar',
      'Monitoring & Sanksi',
      [
        { header: 'Kode Tiket', value: (r) => r.ticketId ?? 'INACT-30D' },
        { header: 'Tanggal', value: (r) => r.date },
        { header: 'Mitra Supplier', value: (r) => r.entityName },
        { header: 'Produk / Unit', value: (r) => r.productName ?? r.departmentOrUnit },
        { header: 'Ringkasan Temuan', value: (r) => r.defectType ?? r.issue },
        { header: 'Status Sanksi', value: (r) => r.severity },
        { header: 'Komitmen Perbaikan', value: (r) => r.supplierResponse ?? '-' },
      ],
      displayedRecords
    );
  };

  return (
    <div className="space-y-5 animate-fadeIn select-none">
      {/* 1. 4 Kartu KPI Ringkasan */}
      <ComplianceKpiCards
        normalCount={records.filter((r) => r.severity === 'Normal').length}
        defectActiveCount={defectRecords.filter((r) => r.severity !== 'Normal').length}
        inactivityCount={inactivityRecords.filter((r) => (r.inactiveDays ?? 0) >= 23).length}
        showForm={showForm}
        isReadOnly={!canEdit}
        onToggleForm={() => setShowForm((v) => !v)}
        onExportExcel={handleExportExcel}
      />

      {/* 2. Modal Tambah Laporan & Sanksi (khusus Admin Toko) */}
      {canEdit && (
        <ComplianceRecordForm
          isOpen={showForm}
          onClose={() => setShowForm(false)}
          onSubmit={handleCreateRecord}
        />
      )}

      {/* 3. Master-Detail Workspace: Daftar Tiket & Panel Sanksi */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-6">
          <ComplianceRecordList
            records={displayedRecords}
            activeTab={activeTab}
            selectedId={activeRecord?.id ?? ''}
            defectCount={defectRecords.length}
            inactivityCount={inactivityRecords.length}
            onTabChange={setActiveTab}
            onSelect={(rec) => setSelectedId(rec.id)}
          />
        </div>
        <div className="lg:col-span-6 space-y-4">
          {activeRecord && isSupplier && activeTab === 'defect' && (
            <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-3 text-xs">
              <div className="font-medium text-sm text-[#18221D]">
                Tindak Lanjut Perbaikan Supplier ({activeRecord.ticketId})
              </div>
              <p className="text-[#526058]">{activeRecord.issue}</p>
              {acceptedFixIds[activeRecord.id] ? (
                <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#B7DFC7] text-[#165239]">
                  <strong>FIX_ACCEPTED_BY_SUPPLIER:</strong> {acceptedFixIds[activeRecord.id]}
                </div>
              ) : (
                <div className="space-y-2">
                  <textarea
                    rows={2}
                    value={fixPlanNote}
                    onChange={(e) => setFixPlanNote(e.target.value)}
                    placeholder="Tulis rencana perbaikan mutu/kemasan..."
                    className="w-full p-2.5 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const trimmed = fixPlanNote.trim();
                      if (!trimmed) return;
                      setAcceptedFixIds((prev) => ({ ...prev, [activeRecord.id]: trimmed }));
                      setRecords((prev) =>
                        prev.map((r) =>
                          r.id === activeRecord.id
                            ? { ...r, supplierResponse: `Accept Perbaikan: ${trimmed}` }
                            : r
                        )
                      );
                      setFixPlanNote('');
                    }}
                    className="px-4 py-2 rounded-xl bg-[#165239] text-white font-medium cursor-pointer"
                  >
                    Accept Perbaikan
                  </button>
                </div>
              )}
            </div>
          )}
          {activeRecord && (
            <ComplianceSanctionPanel
              record={activeRecord}
              isReadOnly={!canEdit}
              readOnlyLabel={
                isSupplier
                  ? 'Status Sanksi Berjalan (Hasil Evaluasi Admin Toko)'
                  : 'Status Sanksi Berjalan'
              }
              onApplySanction={(id, severity) =>
                setPendingSanction({ id, severity, entityName: activeRecord.entityName })
              }
            />
          )}
        </div>
      </div>

      <ConfirmActionModal
        isOpen={Boolean(pendingSanction)}
        title={`Terapkan Status "${pendingSanction?.severity ?? ''}"?`}
        description={`Mitra ${pendingSanction?.entityName ?? ''} akan diperbarui status kepatuhannya menjadi ${pendingSanction?.severity ?? ''}.`}
        confirmLabel="Ya, Terapkan"
        tone={pendingSanction?.severity === 'Normal' ? 'primary' : 'warning'}
        onConfirm={() => {
          if (pendingSanction) handleApplySanction(pendingSanction.id, pendingSanction.severity);
          setPendingSanction(null);
        }}
        onCancel={() => setPendingSanction(null)}
      />

      <PageChangeLogCard scope="suppliers" title="Log Perubahan Admin — Monitoring & Sanksi" />
    </div>
  );
};
