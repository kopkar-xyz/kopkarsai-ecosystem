export interface SampleTest {
  id: string;
  productId?: string;
  productName: string;
  supplier: string;
  category: string;
  batchCode: string;
  submittedDate: string;
  dropDateLabel?: string;
  testDateLabel?: string;
  announcementDateLabel?: string;
  image?: string;
  status: 'Menunggu Uji' | 'OK' | 'N-OK';
  stageBadge?:
    | 'DRAFT'
    | 'PENDING_SAMPLE_SUBMISSION'
    | 'SAMPLE_SUBMITTED'
    | 'UNDER_REVIEW'
    | 'APPROVED'
    | 'REVISION_REQUIRED'
    | 'RESUBMISSION_PENDING'
    | 'SCHEDULED'
    | 'IN_TESTING'
    | 'REVISION_NEEDED';
  financialMarginPct?: number;
  costPrice?: number;
  sellingPrice?: number;
  qtyBatch?: number;
  inspectorNote?: string;
  checklist: {
    rasa: boolean;
    kemasan: boolean;
    suhu: boolean;
    porsi: boolean;
  };
}

export interface RevisionLog {
  id: string;
  sampleId: string;
  productName: string;
  supplier: string;
  cycle: number;
  date: string;
  issueSummary: string;
  supplierAction: string;
  status: 'Dalam Perbaikan' | 'Siap Uji Ulang' | 'Selesai';
}
