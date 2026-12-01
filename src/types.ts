export type InstrumentId = 'IAPT' | 'IAPTS' | 'LAMDIK_PBA';

export type StatusCapaian =
  | ''
  | 'Tidak mencapai target'
  | 'mencapai target terakreditasi'
  | 'mencapai target unggul'
  | 'melampaui target unggul';

export type SasaranMutu = 'Masukan' | 'Proses' | 'Luaran/Capaian' | 'Dampak' | 'Umum';

export type StatusRtl = 'Belum Mulai' | 'Dalam Proses' | 'Selesai / Berjalan';

export type PencapaianTargetAkhir = '' | 'TERCAPAI' | 'BELUM';

export type KeputusanRtm =
  | ''
  | 'DIPERTAHANKAN'
  | 'DITINGKATKAN'
  | 'TINDAK_LANJUT_PEMENUHAN';

export type StatusDokumen =
  | 'Draft Desk Evaluation'
  | 'Verifikasi Lapangan (AMI)'
  | 'Finalisasi Bahan RTM'
  | 'Disahkan RTM';

export type UserRole = 'ADMIN' | 'AUDITOR' | 'AUDITEE' | 'PIMPINAN';

export type WorkspaceTab =
  | 'beranda'
  | 'instrumen'
  | 'siklus'
  | 'audit'
  | 'manajemen-risiko'
  | 'rtm'
  | 'pengendalian-rtl'
  | 'peningkatan-mutu'
  | 'ekspor-target-akhir';

export type StatusMitigasiRisiko =
  | 'Belum Dimitigasi'
  | 'Dalam Mitigasi'
  | 'Terkendali';

export type RiskLevel = 'Rendah' | 'Sedang' | 'Tinggi' | 'Ekstrem';

export interface RiskGovernanceEntry {
  unitKerja: string;
  ruangLingkupRenop: string;
  peranManajemenRisiko: string;
  pejabatPic: string;
  tupoksiPengendalian: string;
}

export interface RiskDocumentIdentity {
  institusi: string;
  periodeEvaluasi: string;
  judulDokumen: string;
  nomorDokumen: string;
  tahunAnggaran: string;
  statusDokumen: string;
  dokumenInduk: string;
  acuanOperasional: string;
  tanggalPenetapan: string;
  unitPenerbit: string;
}

export interface RiskSignatoryEntry {
  roleLabel: string;
  unitSubLabel: string;
  name: string;
  idLabel: string;
  statusLabel: string;
}

export interface RiskItem {
  id: string;
  orgId: 'STAIIS';
  instrumentId: InstrumentId;
  cycleId: string;
  kodeRisiko: string;
  indikatorTerkait: string;
  kategoriRisiko?: string;
  sptTerdampak?: string;
  unitKerja: string;
  riskOwner: string;
  pernyataanRisiko: string;
  penyebabRisiko: string;
  dampakRisiko: string;
  pengendalianEksisting?: string;
  kemungkinan: number;
  dampak: number;
  rencanaMitigasi: string;
  kemungkinanResidual: number;
  dampakResidual: number;
  pic: string;
  targetWaktu: string;
  statusMitigasi: StatusMitigasiRisiko;
  isCustom: boolean;
  sortOrder: number;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  role: UserRole;
  unitId?: string;
  inviteId?: string;
}

export interface UnitAssignment {
  id: string;
  email: string;
  displayName: string;
  assignedUnit: string;
  role: 'ADMIN' | 'AUDITEE';
  isActive: boolean;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface AuditSession {
  id: string;
  orgId: 'STAIIS';
  instrumentId: InstrumentId;
  cycleId?: string;
  isActiveCycle?: boolean;
  tahunAkademik: string;
  tanggalAudit: string;
  ketuaAuditor: string;
  anggotaAuditor: string;
  kaprodiAuditee: string;
  statusDokumen: StatusDokumen;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface AuditItem {
  id: string;
  orgId: 'STAIIS';
  instrumentId: InstrumentId;
  cycleId?: string;
  isAudited?: boolean;
  code: string;
  groupId: string;
  groupName: string;
  indikatorNo: number;
  indikatorJudul: string;
  aspek: string;
  sumberData: string;
  sasaran: SasaranMutu;
  targetTerakreditasi: string;
  targetUnggul: string;
  targetSiklus?: string;
  persentaseTargetAkhir?: number;
  pencapaianTargetAkhir?: PencapaianTargetAkhir;
  keputusanRtm?: KeputusanRtm;
  status: StatusCapaian;
  realisasi: string;
  evidenceLink: string;
  catatanRtl: string;
  pic: string;
  targetWaktu: string;
  statusRtl: StatusRtl;
  isCustom: boolean;
  sortOrder: number;
  updatedBy: string;
  updatedAt?: unknown;
}

export interface GroupMeta {
  id: string;
  code: string;
  name: string;
}

export interface InstrumentConfig {
  id: InstrumentId;
  codeLabel: string;
  shortLabel: string;
  title: string;
  unitName: string;
  regulasi: string;
  summaryText: string;
  groupLabelPlural: string;
  groupLabelSingular: string;
  itemCodePrefixLabel: string;
  hasSasaranFilter: boolean;
  hasLamdikScoreProjection: boolean;
  defaultPic: string;
  groups: GroupMeta[];
}

export interface GroupStats {
  no: number;
  groupId: string;
  groupCode: string;
  groupName: string;
  total: number;
  'Tidak mencapai target': number;
  'mencapai target terakreditasi': number;
  'mencapai target unggul': number;
  'melampaui target unggul': number;
  unfilled: number;
  filled: number;
  compliantCount: number;
  compliantPct: number;
}

export interface InstrumentStats {
  total: number;
  filled: number;
  filledPct: number;
  counts: Record<Exclude<StatusCapaian, ''>, number> & { unfilled: number };
  compliantCount: number;
  compliancePct: number;
  lamdikScore: number;
  lamdikPredikat: 'UNGGUL' | 'BAIK SEKALI' | 'BAIK' | 'BELUM MEMENUHI';
  byGroup: GroupStats[];
}

export interface ToastMessage {
  id: string;
  message: string;
  tone: 'success' | 'warning' | 'error' | 'info';
}
