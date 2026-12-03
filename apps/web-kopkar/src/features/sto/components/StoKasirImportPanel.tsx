import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Upload } from 'lucide-react';
import type { StoStockItem } from '../data/stoData';
import { ConfirmActionModal } from '../../../components/ui/ConfirmActionModal';

interface StoKasirImportPanelProps {
  items: StoStockItem[];
  onApplyKasirSales: (salesBySkuOrName: Record<string, number>, batchLabel: string) => void;
}

interface ParsedKasirRow {
  key: string;
  label: string;
  qtySold: number;
  matchedItem?: StoStockItem;
  remainingAfter: number;
  hasIssue: boolean;
  issueReason?: string;
}

const IMPORT_HASH_KEY = 'kopkar_sto_imported_batches_v1';

function computeBatchFingerprint(fileName: string, rows: Array<{ key: string; qtySold: number }>): string {
  return `${fileName}|${rows.map((r) => `${r.key.toLowerCase()}:${r.qtySold}`).join(',')}`;
}

function loadImportedFingerprints(): Record<string, string> {
  try {
    const raw = localStorage.getItem(IMPORT_HASH_KEY);
    return raw ? (JSON.parse(raw) as Record<string, string>) : {};
  } catch {
    return {};
  }
}

export const StoKasirImportPanel: React.FC<StoKasirImportPanelProps> = ({
  items,
  onApplyKasirSales,
}) => {
  const [batchName, setBatchName] = useState('');
  const [rawRows, setRawRows] = useState<Array<{ key: string; label: string; qtySold: number }>>([]);
  const [applied, setApplied] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [importedMap, setImportedMap] = useState<Record<string, string>>(loadImportedFingerprints);

  const parseCsv = (raw: string, label: string) => {
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    const parsed: Array<{ key: string; label: string; qtySold: number }> = [];
    for (const line of lines) {
      const cols = line.split(/[;,|\t]/).map((c) => c.trim());
      if (cols.length < 2) continue;
      const maybeQty = Number(cols[cols.length - 1]);
      if (Number.isNaN(maybeQty)) continue;
      parsed.push({
        key: cols[0],
        label: cols.length >= 3 ? cols[1] : cols[0],
        qtySold: Math.max(0, maybeQty),
      });
    }
    setBatchName(label);
    setRawRows(parsed);
    setApplied(false);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => parseCsv(String(reader.result || ''), file.name);
    reader.readAsText(file);
  };

  const handleSimulateSample = () => {
    const sampleCsv = [
      'SKU,Nama Barang,Qty Terjual',
      ...items.slice(0, 3).map((it, idx) => `${it.sku},${it.productName},${4 + idx * 2}`),
      'SKU-UNKNOWN-99,Item Kasir Tidak Terdaftar,3',
    ].join('\n');
    parseCsv(sampleCsv, `simulasi_kasir_${new Date().toISOString().slice(0, 10)}.csv`);
  };

  const evaluatedRows: ParsedKasirRow[] = useMemo(() => {
    return rawRows.map((row) => {
      const matched = items.find(
        (it) =>
          it.sku.toLowerCase() === row.key.toLowerCase() ||
          it.productName.toLowerCase() === row.label.toLowerCase()
      );
      if (!matched) {
        return { ...row, remainingAfter: 0, hasIssue: true, issueReason: 'SKU tidak ditemukan di STO' };
      }
      const after = matched.qtyIncoming - row.qtySold - (matched.soldOnline ?? 0);
      if (after < 0) {
        return {
          ...row,
          matchedItem: matched,
          remainingAfter: after,
          hasIssue: true,
          issueReason: `Selisih minus (${after} pcs)`,
        };
      }
      return { ...row, matchedItem: matched, remainingAfter: after, hasIssue: false };
    });
  }, [items, rawRows]);

  const fingerprint = rawRows.length > 0 ? computeBatchFingerprint(batchName, rawRows) : '';
  const duplicateAt = fingerprint ? importedMap[fingerprint] : undefined;
  const matchedCount = evaluatedRows.filter((r) => !r.hasIssue).length;
  const issueCount = evaluatedRows.filter((r) => r.hasIssue).length;

  const handleConfirmApply = () => {
    if (!fingerprint || duplicateAt) return;
    const map: Record<string, number> = {};
    for (const row of evaluatedRows) {
      if (!row.matchedItem) continue;
      map[row.key.toLowerCase()] = row.qtySold;
      map[row.label.toLowerCase()] = row.qtySold;
    }
    const nextImported = {
      ...importedMap,
      [fingerprint]: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) + ' WIB',
    };
    setImportedMap(nextImported);
    try {
      localStorage.setItem(IMPORT_HASH_KEY, JSON.stringify(nextImported));
    } catch {
      // Ignore storage error
    }
    onApplyKasirSales(map, batchName);
    setApplied(true);
    setConfirmOpen(false);
  };

  return (
    <div className="bg-white rounded-2xl border border-[#EAE4D3] p-5 space-y-4 text-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#F0EBDC]">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#EAF4EE] text-[#165239] flex items-center justify-center">
            <FileSpreadsheet className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-semibold text-[13.5px] text-[#18221D]">
              Import STO Penjualan Kasir Offline (Anti-Duplikasi)
            </h3>
            <p className="text-[11.5px] text-[#7A867E]">
              Rumus: Sisa Akhir = Stok Awal − Terjual Kasir Fisik − Terjual Online (Marketplace)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleSimulateSample}
            className="px-3 py-1.5 rounded-xl border border-[#EAE4D3] bg-[#FAF8F2] hover:bg-[#F0EBDC] font-medium cursor-pointer"
          >
            Simulasi File Kasir
          </button>
          <label className="px-3.5 py-1.5 rounded-xl bg-[#165239] hover:bg-[#11402c] text-white font-semibold inline-flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Unggah CSV / Excel</span>
            <input type="file" accept=".csv,.txt,.tsv,.xls,.xlsx" onChange={handleFileChange} className="hidden" />
          </label>
        </div>
      </div>

      {duplicateAt && (
        <div className="p-3 rounded-xl bg-[#FEF2F2] border border-[#FCA5A5] text-[#B91C1C] flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>
            <strong>Proteksi Anti-Duplikasi Aktif:</strong> File/batch <code>{batchName}</code> sudah pernah diimpor pada pukul <strong>{duplicateAt}</strong>. Pemotongan stok diblokir agar stok tidak terpotong dua kali.
          </span>
        </div>
      )}

      {evaluatedRows.length > 0 ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            <div className="p-3 rounded-xl bg-[#EAF4EE] border border-[#B7DFC7]">
              <div className="text-[11px] text-[#165239]">Produk Cocok (Valid)</div>
              <div className="text-base font-bold text-[#165239] tabular-nums">{matchedCount} produk</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FEF3C7] border border-[#FCD34D]">
              <div className="text-[11px] text-[#B45309]">Produk Bermasalah / Selisih</div>
              <div className="text-base font-bold text-[#B45309] tabular-nums">{issueCount} baris</div>
            </div>
            <div className="p-3 rounded-xl bg-[#FAF8F2] border border-[#EAE4D3] col-span-2 sm:col-span-1">
              <div className="text-[11px] text-[#7A867E]">Sumber File</div>
              <div className="text-xs font-semibold text-[#18221D] truncate mt-0.5">{batchName}</div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#FAF8F2] border-b border-[#EAE4D3] text-[#526058]">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">SKU / Barcode</th>
                  <th className="py-2.5 px-3 font-semibold">Nama Barang</th>
                  <th className="py-2.5 px-3 font-semibold">Terjual Kasir</th>
                  <th className="py-2.5 px-3 font-semibold">Stok Akhir</th>
                  <th className="py-2.5 px-3 font-semibold">Status Rekonsiliasi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F0EBDC]">
                {evaluatedRows.map((row, idx) => (
                  <tr key={`${row.key}-${idx}`} className={row.hasIssue ? 'bg-[#FFFBEB]' : ''}>
                    <td className="py-2 px-3 font-mono text-[#526058]">{row.key}</td>
                    <td className="py-2 px-3 font-medium text-[#18221D]">{row.label}</td>
                    <td className="py-2 px-3 font-bold text-[#165239] tabular-nums">{row.qtySold} pcs</td>
                    <td className="py-2 px-3 font-semibold tabular-nums">
                      {row.matchedItem ? `${Math.max(0, row.remainingAfter)} pcs` : '—'}
                    </td>
                    <td className="py-2 px-3">
                      {row.hasIssue ? (
                        <span className="text-[#B91C1C] font-semibold">{row.issueReason}</span>
                      ) : (
                        <span className="text-[#15803D] font-semibold">Cocok &amp; Siap Potong</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2">
            {applied && (
              <span className="inline-flex items-center gap-1 text-[#15803D] font-medium">
                <CheckCircle2 className="w-4 h-4" />
                Stok sistem berhasil direkonsiliasi!
              </span>
            )}
            <button
              type="button"
              disabled={Boolean(duplicateAt) || matchedCount === 0}
              onClick={() => setConfirmOpen(true)}
              className="px-4 py-2 rounded-xl bg-[#165239] text-white font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
            >
              Terapkan Rekonsiliasi STO ({matchedCount} Produk)
            </button>
          </div>
        </div>
      ) : (
        <p className="text-[#7A867E] py-4 text-center">
          Unggah file laporan kasir (<code>SKU,Nama Barang,Qty Terjual</code>) atau klik <strong>Simulasi File Kasir</strong> untuk melihat ringkasan rekonsiliasi.
        </p>
      )}

      <ConfirmActionModal
        isOpen={confirmOpen}
        title="Terapkan Rekonsiliasi STO Kasir?"
        description={`Sebanyak ${matchedCount} produk valid akan dipotong stoknya berdasarkan penjualan kasir (${batchName}). Batch ini akan dikunci agar tidak bisa diimpor dua kali.`}
        confirmLabel="Ya, Terapkan Pemotongan Stok"
        onConfirm={handleConfirmApply}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
