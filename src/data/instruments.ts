import {
  AuditItem,
  AuditSession,
  InstrumentConfig,
  InstrumentId,
  InstrumentStats,
  KeputusanRtm,
  PencapaianTargetAkhir,
  SasaranMutu,
  StatusCapaian,
  StatusDokumen,
  StatusRtl,
} from '../types';

export const ORG_ID = 'STAIIS' as const;

export const KLASTER_GROUPS = [
  { id: 'Budaya Mutu', code: 'Klaster 1', name: 'Budaya Mutu' },
  { id: 'Relevansi Pendidikan', code: 'Klaster 2', name: 'Relevansi Pendidikan' },
  { id: 'Relevansi Penelitian', code: 'Klaster 3', name: 'Relevansi Penelitian' },
  { id: 'Relevansi PkM', code: 'Klaster 4', name: 'Relevansi PkM' },
  { id: 'Akuntabilitas', code: 'Klaster 5', name: 'Akuntabilitas' },
  { id: 'Diferensiasi Misi', code: 'Klaster 6', name: 'Diferensiasi Misi' },
] as const;

export const KRITERIA_LAMDIK_GROUPS = [
  { id: 'K1', code: 'Kriteria 1', name: 'Visi, Misi, Tujuan, dan Strategi (VMTS)' },
  { id: 'K2', code: 'Kriteria 2', name: 'Tata Pamong, Tata Kelola, dan Kerjasama' },
  { id: 'K3', code: 'Kriteria 3', name: 'Mahasiswa' },
  { id: 'K4', code: 'Kriteria 4', name: 'Sumber Daya Manusia (DTPS & Tendik)' },
  { id: 'K5', code: 'Kriteria 5', name: 'Keuangan, Sarana, dan Prasarana' },
  { id: 'K6', code: 'Kriteria 6', name: 'Pendidikan (Kurikulum OBE & Pembelajaran PBA)' },
  { id: 'K7', code: 'Kriteria 7', name: 'Penelitian' },
  { id: 'K8', code: 'Kriteria 8', name: 'Pengabdian kepada Masyarakat (PkM)' },
  { id: 'K9', code: 'Kriteria 9', name: 'Luaran dan Capaian Tridharma' },
] as const;

export const STATUS_CATEGORIES: Exclude<StatusCapaian, ''>[] = [
  'Tidak mencapai target',
  'mencapai target terakreditasi',
  'mencapai target unggul',
  'melampaui target unggul',
];

export const SASARAN_OPTIONS: SasaranMutu[] = [
  'Masukan',
  'Proses',
  'Luaran/Capaian',
  'Dampak',
];

export const STATUS_RTL_OPTIONS: StatusRtl[] = [
  'Belum Mulai',
  'Dalam Proses',
  'Selesai / Berjalan',
];

export const STATUS_DOKUMEN_OPTIONS: StatusDokumen[] = [
  'Draft Desk Evaluation',
  'Verifikasi Lapangan (AMI)',
  'Finalisasi Bahan RTM',
  'Disahkan RTM',
];

export const PJ_OPTIONS = [
  'Ketua',
  'LPM',
  'LPPM',
  'Bagian Akademik',
  'Bagian Umum (Keuangan, Sarpras & SDM)',
  'Bagian Kemahasiswaan',
  'Administrasi',
  'Kepesantrenan',
] as const;

export type PjUnit = (typeof PJ_OPTIONS)[number];

export function inferPjForAuditItem(
  item: Pick<AuditItem, 'code' | 'groupId' | 'indikatorJudul' | 'aspek'> & {
    pic?: string;
  }
): PjUnit {
  const rawPic = (item.pic || '').trim();
  if ((PJ_OPTIONS as readonly string[]).includes(rawPic)) {
    return rawPic as PjUnit;
  }

  const hay = `${item.groupId} ${item.indikatorJudul} ${item.aspek} ${rawPic}`.toLowerCase();

  if (
    /pesantren|kepesantrenan|ma'had|mahad|turats|tahfidz|asrama|mu'adalah/.test(
      hay
    )
  ) {
    return 'Kepesantrenan';
  }
  if (
    /\blppm\b|penelitian|pengabdian|\bpkm\b|publikasi|jurnal|sinta|\bhki\b|riset|relevansi penelitian|relevansi pkm|\bk7\b|\bk8\b/.test(
      hay
    ) ||
    item.groupId === 'K7' ||
    item.groupId === 'K8' ||
    item.groupId === 'Relevansi Penelitian' ||
    item.groupId === 'Relevansi PkM'
  ) {
    return 'LPPM';
  }
  if (
    /kemahasiswaan|mahasiswa|alumni|tracer|prestasi|waket iii|pembina bakat|karir|rekognisi lulusan/.test(
      hay
    ) ||
    item.groupId === 'K3'
  ) {
    return 'Bagian Kemahasiswaan';
  }
  if (
    /keuangan|sarpras|sarana|prasarana|\bsdm\b|\bdtps\b|dosen|tendik|akuntabilitas|waket ii|pendanaan|dana|\bkap\b|perpustakaan|laboratorium|kualifikasi/.test(
      hay
    ) ||
    item.groupId === 'K4' ||
    item.groupId === 'K5' ||
    item.groupId === 'Akuntabilitas'
  ) {
    return 'Bagian Umum (Keuangan, Sarpras & SDM)';
  }
  if (
    /administrasi|pd-dikti|pddikti|siakad|tata usaha|arsip|persuratan|kepegawaian|pelaporan|pangkalan data/.test(
      hay
    )
  ) {
    return 'Administrasi';
  }
  if (
    /\blpm\b|spmi|ami\b|ppepp|\brtm\b|budaya mutu|audit mutu|penjaminan mutu/.test(
      hay
    ) ||
    item.groupId === 'Budaya Mutu'
  ) {
    return 'LPM';
  }
  if (
    /\bketua\b|vmts|visi|misi|renstra|renop|statuta|pimpinan|senat|tata pamong|tata kelola|kerjasama|\bmou\b|diferensiasi misi/.test(
      hay
    ) ||
    item.groupId === 'K1' ||
    item.groupId === 'K2' ||
    item.groupId === 'Diferensiasi Misi'
  ) {
    return 'Ketua';
  }
  return 'Bagian Akademik';
}

export function resolveEffectivePj(
  item: Pick<AuditItem, 'code' | 'groupId' | 'indikatorJudul' | 'aspek' | 'pic'>
): string {
  const trimmed = (item.pic || '').trim();
  if ((PJ_OPTIONS as readonly string[]).includes(trimmed)) {
    return trimmed;
  }
  return inferPjForAuditItem(item);
}

export const KEPUTUSAN_RTM_META: Record<
  Exclude<KeputusanRtm, ''>,
  {
    label: string;
    shortLabel: string;
    description: string;
    badgeClass: string;
  }
> = {
  DIPERTAHANKAN: {
    label: 'Dipertahankan',
    shortLabel: 'Dipertahankan',
    description: 'Target akhir tercapai; standar mutu dipertahankan pada siklus berikutnya.',
    badgeClass: 'bg-blue-50 text-blue-800 border-blue-200',
  },
  DITINGKATKAN: {
    label: 'Ditingkatkan (Melampaui/Peningkatan Standar)',
    shortLabel: 'Ditingkatkan',
    description: 'Target akhir tercapai/melampaui; standar ditingkatkan pada siklus PPEPP berikutnya.',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  },
  TINDAK_LANJUT_PEMENUHAN: {
    label: 'Temuan — Tindak Lanjut Pemenuhan',
    shortLabel: 'Tindak Lanjut Pemenuhan',
    description: 'Belum mencapai target akhir; dilanjutkan sebagai temuan AMI untuk pemenuhan.',
    badgeClass: 'bg-rose-50 text-rose-800 border-rose-200',
  },
};

export function getDefaultPersentaseTargetAkhir(status: StatusCapaian): number {
  switch (status) {
    case 'melampaui target unggul':
      return 100;
    case 'mencapai target unggul':
      return 100;
    case 'mencapai target terakreditasi':
      return 75;
    case 'Tidak mencapai target':
      return 40;
    default:
      return 0;
  }
}

export function getEffectivePersentaseTargetAkhir(item: AuditItem): {
  value: number;
  isManual: boolean;
} {
  if (
    typeof item.persentaseTargetAkhir === 'number' &&
    !Number.isNaN(item.persentaseTargetAkhir)
  ) {
    return {
      value: Math.min(100, Math.max(0, Math.round(item.persentaseTargetAkhir))),
      isManual: true,
    };
  }
  return {
    value: getDefaultPersentaseTargetAkhir(item.status),
    isManual: false,
  };
}

export function getRecommendedRtmDecision(item: AuditItem): {
  pencapaian: Exclude<PencapaianTargetAkhir, ''>;
  keputusan: Exclude<KeputusanRtm, ''>;
} {
  const { value: pct, isManual } = getEffectivePersentaseTargetAkhir(item);
  if (item.status === 'melampaui target unggul') {
    return { pencapaian: 'TERCAPAI', keputusan: 'DITINGKATKAN' };
  }
  if (item.status === 'mencapai target unggul' || (isManual && pct >= 100)) {
    return { pencapaian: 'TERCAPAI', keputusan: 'DIPERTAHANKAN' };
  }
  return { pencapaian: 'BELUM', keputusan: 'TINDAK_LANJUT_PEMENUHAN' };
}

export const STATUS_META: Record<
  Exclude<StatusCapaian, ''>,
  {
    shortLabel: string;
    description: string;
    chartColor: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
    selectClass: string;
    activeCardClass: string;
  }
> = {
  'Tidak mencapai target': {
    shortLabel: 'Tidak Mencapai Target',
    description: 'Temuan Mayor/Minor — wajib RTL prioritas',
    chartColor: '#e11d48',
    textClass: 'text-rose-700',
    bgClass: 'bg-rose-50',
    borderClass: 'border-rose-200',
    selectClass: 'bg-rose-50 text-rose-800 border-rose-300 font-semibold',
    activeCardClass: 'border-rose-500 ring-2 ring-rose-200 bg-rose-50/50',
  },
  'mencapai target terakreditasi': {
    shortLabel: 'Mencapai Terakreditasi',
    description: 'Memenuhi ambang batas minimal akreditasi',
    chartColor: '#d97706',
    textClass: 'text-amber-700',
    bgClass: 'bg-amber-50',
    borderClass: 'border-amber-200',
    selectClass: 'bg-amber-50 text-amber-900 border-amber-300 font-semibold',
    activeCardClass: 'border-amber-500 ring-2 ring-amber-200 bg-amber-50/50',
  },
  'mencapai target unggul': {
    shortLabel: 'Mencapai Unggul',
    description: 'Memenuhi kriteria peringkat unggul',
    chartColor: '#2563eb',
    textClass: 'text-blue-700',
    bgClass: 'bg-blue-50',
    borderClass: 'border-blue-200',
    selectClass: 'bg-blue-50 text-blue-900 border-blue-300 font-semibold',
    activeCardClass: 'border-blue-500 ring-2 ring-blue-200 bg-blue-50/50',
  },
  'melampaui target unggul': {
    shortLabel: 'Melampaui Unggul',
    description: 'Praktik baik / melampaui standar keunggulan',
    chartColor: '#059669',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50',
    borderClass: 'border-emerald-200',
    selectClass: 'bg-emerald-50 text-emerald-900 border-emerald-300 font-semibold',
    activeCardClass: 'border-emerald-500 ring-2 ring-emerald-200 bg-emerald-50/50',
  },
};

export const UNFILLED_CHART_COLOR = '#cbd5e1';

export const OFFICIAL_SIGNATORIES = [
  {
    header: 'Penyusun & Evaluator',
    roleTitle: 'Ketua Lembaga Penjaminan Mutu (LPM)',
    name: 'Moh Musyfiq Khazin, S.H., M.A.',
    idLabel: 'NUPTK. 8548775676130202',
    signatureHint: 'Tanda Tangan',
  },
  {
    header: 'Pengelola Data & Auditor',
    roleTitle: 'Pengelola Data / Tim AMI',
    name: 'Subadar, S.H., M.Ag.',
    idLabel: 'NIY. 0222603982021',
    signatureHint: 'Tanda Tangan',
  },
  {
    header: 'Menyetujui',
    roleTitle: 'Wakil Ketua Bidang Akademik (WAKET I)',
    name: 'Machrus Ali Syifa, M.H.',
    idLabel: 'NUPTK. 6550770671130303',
    signatureHint: 'Tanda Tangan',
  },
  {
    header: 'Mengetahui & Mengesahkan',
    roleTitle: "Ketua STAI Imam Syafi'i Cianjur",
    name: "K.H. Abd. Rachman Na'im, Lc., M.M.",
    idLabel: 'NIDN. 2112065901',
    signatureHint: 'Tanda Tangan & Stempel',
  },
] as const;

export const INSTRUMENT_CONFIGS: Record<InstrumentId, InstrumentConfig> = {
  IAPT: {
    id: 'IAPT',
    codeLabel: 'AMI STAI',
    shortLabel: 'AMI STAI',
    title: "Audit Mutu Internal (AMI STAI) — Tingkat Institusi STAI Imam Syafi'i Cianjur",
    unitName: "STAI Imam Syafi'i Cianjur (Institusi / UPPS)",
    regulasi: 'Lampiran 3c PerBAN-PT No. 35 Tahun 2025 · 39 Indikator (58 Aspek Kerja)',
    summaryText:
      'Menggunakan 6 Klaster Evaluasi Mutu (Budaya Mutu, Relevansi Pendidikan, Penelitian, PkM, Akuntabilitas, Diferensiasi Misi) untuk evaluasi kinerja tingkat institusi.',
    groupLabelPlural: '6 Klaster Akreditasi',
    groupLabelSingular: 'Klaster BAN-PT',
    itemCodePrefixLabel: 'Indikator',
    hasSasaranFilter: true,
    hasLamdikScoreProjection: false,
    defaultPic: 'Ketua LPM & Tim Unit Terkait',
    groups: [...KLASTER_GROUPS],
  },
  IAPTS: {
    id: 'IAPTS',
    codeLabel: 'AMI Prodi ASH',
    shortLabel: 'AMI Kinerja Prodi ASH',
    title: 'Audit Mutu Internal Kinerja Prodi — S1 Ahwal Al-Syakhshiyyah (ASH)',
    unitName: 'Program Studi S1 Ahwal Al-Syakhshiyyah (ASH)',
    regulasi: 'Lampiran 3g PerBAN-PT No. 36 Tahun 2025 · 39 Butir (58 Aspek Kerja)',
    summaryText:
      'Menggunakan 6 Klaster Evaluasi Kinerja Program Studi yang disesuaikan dengan kekhasan Prodi Ahwal Al-Syakhshiyyah (Hukum Keluarga Islam) & praktik peradilan/KUA.',
    groupLabelPlural: '6 Klaster Akreditasi',
    groupLabelSingular: 'Klaster BAN-PT',
    itemCodePrefixLabel: 'Butir',
    hasSasaranFilter: true,
    hasLamdikScoreProjection: false,
    defaultPic: 'Kaprodi S1 ASH',
    groups: [...KLASTER_GROUPS],
  },
  LAMDIK_PBA: {
    id: 'LAMDIK_PBA',
    codeLabel: 'AMI Prodi PBA',
    shortLabel: 'AMI Kinerja Prodi PBA',
    title: 'Audit Mutu Internal Kinerja Prodi — S1 Pendidikan Bahasa Arab (PBA)',
    unitName: 'Program Studi S1 Pendidikan Bahasa Arab (PBA)',
    regulasi: '9 Kriteria Kinerja Program Studi (23 Elemen Baku)',
    summaryText:
      'Menggunakan 9 Kriteria Kinerja Prodi PBA (VMTS hingga Luaran Tridharma) dengan skala 4 status baku, rujukan DKPS, tautan eviden Drive, pengendalian problematika, dan proyeksi indeks.',
    groupLabelPlural: '9 Kriteria Kinerja',
    groupLabelSingular: 'Kriteria Kinerja',
    itemCodePrefixLabel: 'Elemen',
    hasSasaranFilter: false,
    hasLamdikScoreProjection: true,
    defaultPic: 'Kaprodi S1 PBA',
    groups: [...KRITERIA_LAMDIK_GROUPS],
  },
};

export const INSTRUMENT_ORDER: InstrumentId[] = ['IAPT', 'IAPTS', 'LAMDIK_PBA'];

export const DEFAULT_CYCLE_ID = 'default';
export const BANK_DATA_CYCLE_ID = 'BANK_DATA';

export function toFirestoreDocId(instrumentId: InstrumentId, code: string): string {
  const safeCode = code.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${instrumentId}__${safeCode}`.slice(0, 128);
}

export function toCycleSessionDocId(
  instrumentId: InstrumentId,
  cycleId: string = DEFAULT_CYCLE_ID
): string {
  if (!cycleId || cycleId === DEFAULT_CYCLE_ID) {
    return instrumentId;
  }
  const safeCycle = cycleId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  return `${instrumentId}__${safeCycle}`.slice(0, 128);
}

export function toCycleItemDocId(
  instrumentId: InstrumentId,
  code: string,
  cycleId: string = DEFAULT_CYCLE_ID
): string {
  if (!cycleId || cycleId === DEFAULT_CYCLE_ID) {
    return toFirestoreDocId(instrumentId, code);
  }
  const safeCycle = cycleId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  const safeCode = code.replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${instrumentId}__${safeCycle}__${safeCode}`.slice(0, 128);
}

export function getDefaultSessionForInstrument(
  instrumentId: InstrumentId,
  uid: string,
  cycleId: string = DEFAULT_CYCLE_ID
): Omit<AuditSession, 'updatedAt'> {
  const defaultAuditeeByInstrument: Record<InstrumentId, string> = {
    IAPT: "Pimpinan STAI Imam Syafi'i Cianjur",
    IAPTS: 'Ketua Prodi S1 Ahwal Al-Syakhshiyyah (ASH)',
    LAMDIK_PBA: 'Ketua Prodi S1 Pendidikan Bahasa Arab (PBA)',
  };

  const base: Omit<AuditSession, 'updatedAt'> = {
    id: toCycleSessionDocId(instrumentId, cycleId),
    orgId: ORG_ID,
    instrumentId,
    tahunAkademik: '2025/2026 (Siklus AMI V)',
    tanggalAudit: '2026-11-26',
    ketuaAuditor: 'Moh Musyfiq Khazin, S.H., M.A.',
    anggotaAuditor: 'Subadar, S.H., M.Ag. & Tim Auditor LPM STAIIS',
    kaprodiAuditee: defaultAuditeeByInstrument[instrumentId],
    statusDokumen: 'Verifikasi Lapangan (AMI)',
    updatedBy: uid,
  };

  if (cycleId && cycleId !== DEFAULT_CYCLE_ID) {
    base.cycleId = cycleId;
    base.isActiveCycle = true;
  }

  return base;
}

interface RawBanptSeed {
  id: string;
  klaster: string;
  indikatorNo: number;
  indikatorJudul: string;
  aspek: string;
  sumberData: string;
  sasaran: Exclude<SasaranMutu, 'Umum'>;
  targetTerakreditasi: string;
  targetUnggul: string;
  status: StatusCapaian;
  realisasi: string;
  catatan: string;
}

interface RawLamdikSeed {
  id: string;
  kriteria: string;
  aspek: string;
  rujukan: string;
  targetMin: string;
  targetUnggul: string;
  realisasi: string;
  link: string;
  status: StatusCapaian;
  rtl: string;
  pic: string;
  targetWaktu: string;
  statusRtl: StatusRtl;
}

const IAPT_SEED_ITEMS: RawBanptSeed[] = [
  // --- KLASTER 1: BUDAYA MUTU (Indikator 1-4) ---
  {
    id: 'IAPT-01-A',
    klaster: 'Budaya Mutu',
    indikatorNo: 1,
    indikatorJudul: 'SPMI yang ditetapkan, dilaksanakan, dievaluasi, dan ditingkatkan secara berkelanjutan (PPEPP)',
    aspek: 'Keberadaan dan implementasi siklus PPEPP SPMI institusi (Kebijakan, Manual/Pedoman PPEPP, Standar, Formulir & Dokumentasi)',
    sumberData: 'Dokumen SPMI (Buku 1–4), SK LPM, Laporan PPEPP, RTM',
    sasaran: 'Proses',
    targetTerakreditasi: 'Terdokumentasi & berjalan di unit',
    targetUnggul: 'Terintegrasi berbasis risiko & mutakhir berkelanjutan',
    status: 'mencapai target terakreditasi',
    realisasi: 'Buku 1–4 SPMI berbasis risiko disusun; siklus PPEPP, AMI, dan RTM 20–21 Nov 2026 berjalan.',
    catatan: 'Risiko tata kelola: struktur LPM belum memuat unit/koordinator Manajemen Risiko khusus & penomoran/tanggal SK Buku 1–4 serta SK LPM (068) perlu disinkronkan.',
  },
  {
    id: 'IAPT-02-A',
    klaster: 'Budaya Mutu',
    indikatorNo: 2,
    indikatorJudul: 'Keterlaksanaan Audit Mutu Internal (AMI) dan Tindak Lanjut (RTL) berbasis risiko',
    aspek: 'Pelaksanaan AMI tahunan, pemetaan risiko (Risk Register/Peta Risiko), dan penyelesaian Rencana Tindak Lanjut (RTL)',
    sumberData: 'Laporan Hasil AMI, Risk Register, Berita Acara RTM, Matriks RTL',
    sasaran: 'Proses',
    targetTerakreditasi: 'Dilaksanakan rutin & ada RTL',
    targetUnggul: 'Berbasis risiko, tuntas terukur, & terhubung anggaran/IKU',
    status: 'mencapai target terakreditasi',
    realisasi: 'IKU.4.1 pelaksanaan AMI berkala & terdokumentasi 100%; Risk Register & evaluasi Renop 2025 tersedia.',
    catatan: 'RTL: kelompokkan laporan AMI tahunan secara baku per 6 klaster akreditasi dan pantau penyelesaian temuan RTM hingga berstatus closed.',
  },
  {
    id: 'IAPT-03-A',
    klaster: 'Budaya Mutu',
    indikatorNo: 3,
    indikatorJudul: 'Pelaporan pangkalan data dan validitas data institusi pada sistem informasi nasional (PD-Dikti)',
    aspek: 'Ketepatan waktu, kelengkapan, dan validitas sinkronisasi data akademik, dosen, dan mahasiswa ke PD-Dikti',
    sumberData: 'Feeder PD-Dikti, SIAKAD, Berita Acara Rekonsiliasi Data',
    sasaran: 'Proses',
    targetTerakreditasi: 'Pelaporan rutin & data utama sinkron',
    targetUnggul: '100% valid, mutakhir, tanpa anomali & tepat waktu',
    status: 'Tidak mencapai target',
    realisasi: 'Rekonsiliasi 627 mhs (263 lulus, 135 keluar non-lulus, 229 aktif) vs 402 baris Feeder PD-Dikti menemukan anomali.',
    catatan: 'Temuan PD-Dikti: 11 baris anomali tanggal masuk & 1 #VALUE! di 01_DB_Mahasiswa; 4 pasang NIM ganda di 02_Import_PDDIKTI; Faruq Irfan & M. Elyas belum sync lulus.',
  },
  {
    id: 'IAPT-04-A',
    klaster: 'Budaya Mutu',
    indikatorNo: 4,
    indikatorJudul: 'Dampak budaya mutu terhadap kinerja institusi dan pengakuan mutu eksternal',
    aspek: 'Peningkatan kinerja mutu institusi, kepuasan pemangku kepentingan, dan pengakuan akreditasi/sertifikasi',
    sumberData: 'SK Akreditasi, Evaluasi Renstra/Renop, Survei Kepuasan',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Terakreditasi & menunjukkan tren perbaikan',
    targetUnggul: 'Peringkat Unggul / rekognisi tinggi & budaya mutu kuat',
    status: 'mencapai target terakreditasi',
    realisasi: 'Renop 2025 mencatat 12 IKU melampaui, 6 tercapai, 9 belum tercapai; budaya kepesantrenan & kepuasan PkM 93,75%.',
    catatan: 'Risiko keberlanjutan: percepatan studi lanjut S3 (4% vs 10%), JFA Lektor Kepala (0 vs 1), dan audit KAP WTP (0 vs 1).',
  },

  // --- KLASTER 2: RELEVANSI PENDIDIKAN (Indikator 5-15) ---
  {
    id: 'IAPT-05-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 5,
    indikatorJudul: 'Kualitas input mahasiswa dan sistem seleksi penerimaan mahasiswa baru',
    aspek: 'Kualitas calon mahasiswa baru, daya tampung/seleksi, dan pemetaan kompetensi awal (termasuk bahasa Arab & tahfidz)',
    sumberData: 'Data PMB, Placement Test, Basis Data Mahasiswa',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Seleksi berjalan & memenuhi kuota dasar',
    targetUnggul: 'Selektif, kualitas input tinggi, & pemetaan awal terukur',
    status: 'mencapai target terakreditasi',
    realisasi: '627 mahasiswa terdaftar pada basis data induk; placement test bahasa Arab/tahsin & pembinaan asrama berjalan.',
    catatan: 'Risiko input: perbaiki 11 baris anomali tanggal masuk & 1 #VALUE! pada basis data mahasiswa agar kohort valid.',
  },
  {
    id: 'IAPT-06-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 6,
    indikatorJudul: 'Kecukupan dan kualifikasi akademik dosen tetap perguruan tinggi',
    aspek: 'Rasio dosen terhadap mahasiswa dan proporsi dosen tetap berkualifikasi S2/S3 sesuai bidang keilmuan',
    sumberData: 'Database SDM, PDDIKTI, SK Dosen Tetap',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Memenuhi rasio & kualifikasi minimum regulasi',
    targetUnggul: 'Rasio ideal & proporsi dosen S3/pakar tinggi',
    status: 'mencapai target terakreditasi',
    realisasi: 'Dosen tetap memenuhi penugasan prodi (S1 PBA & S1 AS); IKU.4.2 dosen S3/studi lanjut S3 baru 4% (target 10%).',
    catatan: 'Risiko SDM: susun dan realisasikan roadmap studi lanjut S3 dosen tetap secara bertahap.',
  },
  {
    id: 'IAPT-07-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 7,
    indikatorJudul: 'Jabatan fungsional akademik dan sertifikasi pendidik dosen',
    aspek: 'Kepemilikan jabatan fungsional akademik (Asisten Ahli, Lektor, Lektor Kepala, Guru Besar) dan sertifikat pendidik dosen',
    sumberData: 'SK JFA, Sertifikat Pendidik, SISTER/PDDIKTI',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Sebagian besar dosen memiliki JFA/serdos sesuai ketentuan',
    targetUnggul: 'Proporsi tinggi ber-JFA Lektor/Lektor Kepala/GB & tersertifikasi',
    status: 'mencapai target terakreditasi',
    realisasi: 'IKU.1.5 dosen bersertifikat pendidik 45,83% (melampaui target 40%); IKU.4.5 peningkatan Lektor Kepala masih 0 (target 1).',
    catatan: 'Fasilitasi percepatan pengajuan JFA Lektor dan Lektor Kepala bagi dosen memenuhi syarat.',
  },
  {
    id: 'IAPT-08-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 8,
    indikatorJudul: 'Kecukupan dan kompetensi tenaga kependidikan (tendik)',
    aspek: 'Jumlah, kualifikasi, dan kompetensi tenaga kependidikan akademik, administrasi, pustakawan, laboran, dan TI',
    sumberData: 'Kepegawaian, Uraian Tugas, Sertifikat/Pelatihan Tendik',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Mencukupi untuk operasional administrasi harian',
    targetUnggul: 'Mencukupi, tersertifikasi/terlatih, & mendukung layanan digital',
    status: 'mencapai target terakreditasi',
    realisasi: 'Tenaga kependidikan mendukung operasional administrasi, asrama, dan operator PD-Dikti.',
    catatan: 'Tingkatkan pelatihan literasi sistem informasi & validasi data agar pelaporan SIAKAD–PD-Dikti bebas galat.',
  },
  {
    id: 'IAPT-09-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 9,
    indikatorJudul: 'Ketersediaan, aksesibilitas, dan kualitas sarana dan prasarana pendidikan',
    aspek: 'Ruang kelas, perpustakaan/kitab turats, laboratorium/microteaching, asrama, dan fasilitas teknologi informasi',
    sumberData: 'Inventaris Sarpras, Monev Sarpras, K3L',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Memadai untuk pembelajaran & kegiatan kemahasiswaan',
    targetUnggul: 'Modern, terawat, terstandar K3L, & kaya sumber belajar digital',
    status: 'mencapai target terakreditasi',
    realisasi: 'Fasilitas kampus, asrama, dan koleksi kepesantrenan tersedia; IKU.1.6 praktik microteaching (3x/8 keterampilan) masih 0%.',
    catatan: 'Risiko sarpras: revitalisasi sarana praktik microteaching dan jadwalkan pelatihan keterampilan mengajar.',
  },
  {
    id: 'IAPT-10-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 10,
    indikatorJudul: 'Kecukupan dan pengelolaan dana pendidikan',
    aspek: 'Alokasi dana operasional pendidikan per mahasiswa, investasi sarana, dan ketepatan penyerapan anggaran',
    sumberData: 'RKAT, Laporan Realisasi Anggaran, SPJ',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Anggaran tersedia & mencukupi kebutuhan standar',
    targetUnggul: 'Alokasi optimal, berkelanjutan, & didukung diversifikasi dana',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pendanaan operasional berjalan; IKU.4.3 unit usaha kampus aktif (1 unit) berkontribusi pada pendapatan internal.',
    catatan: 'Perkuat diversifikasi sumber pendanaan non-SPP dan tertibkan ketepatan serapan/SPJ.',
  },
  {
    id: 'IAPT-11-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 11,
    indikatorJudul: 'Desain kurikulum berbasis Outcome-Based Education (OBE) dan kesesuaian CPL',
    aspek: 'Struktur kurikulum, perumusan CPL, pemetaan mata kuliah, dan keselarasan dengan profil lulusan & KKNI/SN-Dikti',
    sumberData: 'Dokumen Kurikulum OBE, SK Penetapan Kurikulum',
    sasaran: 'Proses',
    targetTerakreditasi: 'Kurikulum terdokumentasi & memuat CPL terukur',
    targetUnggul: 'Kurikulum OBE mutakhir, adaptif, & terintegrasi riset/kekhasan',
    status: 'mencapai target unggul',
    realisasi: "Kurikulum OBE disusun dan diintegrasikan dengan standar kepesantrenan STAI Imam Syafi'i.",
    catatan: 'Lanjutkan evaluasi berkala keterkaitan CPL dengan profil lulusan dan kebutuhan dunia kerja/pesantren.',
  },
  {
    id: 'IAPT-11-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 11,
    indikatorJudul: 'Desain kurikulum berbasis Outcome-Based Education (OBE) dan kesesuaian CPL',
    aspek: 'Ketersediaan dan mutu Rencana Pembelajaran Semester (RPS) seluruh mata kuliah',
    sumberData: 'Rekap RPS, Validasi Kaprodi/GPM',
    sasaran: 'Proses',
    targetTerakreditasi: 'RPS tersedia untuk mayoritas mata kuliah',
    targetUnggul: '100% MK memiliki RPS berbasis OBE tervalidasi & termutakhirkan',
    status: 'melampaui target unggul',
    realisasi: 'IKU.1.1 RPS OBE terintegrasi SPMI mencapai 100% (melampaui target awal 50%).',
    catatan: 'Pertahankan ketersediaan RPS 100% setiap awal semester serta jaga konsistensi penerapan rubrik asesmennya.',
  },
  {
    id: 'IAPT-12-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 12,
    indikatorJudul: 'Pelaksanaan proses pembelajaran, interaksi, dan beban kerja dosen (BKD/EWMP)',
    aspek: 'Kesesuaian pelaksanaan perkuliahan dengan RPS, kehadiran dosen/mahasiswa, dan pemenuhan BKD/EWMP',
    sumberData: 'Rekap BKD/EWMP TA 2021–2025, Jurnal Perkuliahan, Monev',
    sasaran: 'Proses',
    targetTerakreditasi: 'Proses pembelajaran berjalan sesuai jadwal & BKD terpenuhi',
    targetUnggul: 'Pembelajaran aktif/kolaboratif terukur & BKD/EWMP tertib 100%',
    status: 'mencapai target terakreditasi',
    realisasi: 'Evaluasi beban kerja dosen (BKD, beban ngajar, tugas tambahan) dan monev pembelajaran dilakukan periodik.',
    catatan: 'Optimalkan sinkronisasi rekap BKD/EWMP lintas tahun akademik serta dukung pelaksanaan praktik microteaching.',
  },
  {
    id: 'IAPT-12-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 12,
    indikatorJudul: 'Pelaksanaan proses pembelajaran, interaksi, dan beban kerja dosen (BKD/EWMP)',
    aspek: 'Pembelajaran berbasis pengalaman praktik, keprofesian, dan penguatan karakter keislaman',
    sumberData: 'Laporan Praktik/KPL/KKN, Buku Mutabaah, Program Asrama',
    sasaran: 'Proses',
    targetTerakreditasi: 'Praktik & pembinaan karakter berjalan',
    targetUnggul: 'Terstruktur, terukur capaiannya, & menjadi keunggulan institusi',
    status: 'mencapai target unggul',
    realisasi: 'IKU.5.1 bahasa Arab (90%), IKU.5.2 kitab turats (100%), IKU.5.3 tahfidz (100%), dan IKU.5.4 asrama/ibadah (100%) tercapai tinggi.',
    catatan: 'IKU.1.7 sisipan PAK ≥ 4 SKS (0%) dan IKU.1.8 MBKM luar prodi ≥ 10 SKS (0%) perlu diintegrasikan pada siklus berikutnya.',
  },
  {
    id: 'IAPT-13-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 13,
    indikatorJudul: 'Sistem penilaian pembelajaran yang objektif, transparan, dan akuntabel',
    aspek: 'Penerapan rubrik/kriteria penilaian CPMK, transparansi nilai, dan ketepatan penginputan nilai mahasiswa',
    sumberData: 'Pedoman Penilaian, SIAKAD, Rekap Nilai Muqabalah/Munaqasyah',
    sasaran: 'Proses',
    targetTerakreditasi: 'Penilaian terdokumentasi & nilai diumumkan tepat waktu',
    targetUnggul: 'Asesmen berbasis CPMK/CPL konsisten, transparan, & terintegrasi sistem',
    status: 'mencapai target terakreditasi',
    realisasi: 'Evaluasi IPK 2024 & tren kelulusan Muqabalah/Munaqasyah TA 2021–2025 menunjukkan kelulusan 100% (≥60) dengan IPK tinggi.',
    catatan: 'Lengkapi input nilai Muqabalah & Munaqasyah untuk 17 lulusan TA 2026 (SK Yudisium 20 Nov 2026) di 02_DB_Kelulusan.',
  },
  {
    id: 'IAPT-13-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 13,
    indikatorJudul: 'Sistem penilaian pembelajaran yang objektif, transparan, dan akuntabel',
    aspek: 'Evaluasi hasil belajar mahasiswa dan tindak lanjut akademik terhadap mahasiswa berisiko terlambat/DO',
    sumberData: 'Evaluasi Kohort & Masa Studi, Logbook DPA, Laporan RTM',
    sasaran: 'Proses',
    targetTerakreditasi: 'Evaluasi semesteran berjalan',
    targetUnggul: 'Early warning system aktif & intervensi akademik terukur',
    status: 'Tidak mencapai target',
    realisasi: 'Evaluasi kohort & RTM pengendalian kohort telah dilakukan, namun penyelesaian tugas akhir/skripsi masih sering melewati 8 semester.',
    catatan: 'Terapkan batas bimbingan skripsi 1 semester, bimbingan hybrid, dan program "Sapa Mahasiswa" oleh DPA sejak semester awal.',
  },
  {
    id: 'IAPT-14-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 14,
    indikatorJudul: 'Capaian pembelajaran lulusan (IPK) dan keberhasilan studi mahasiswa',
    aspek: 'Rata-rata Indeks Prestasi Kumulatif (IPK) lulusan',
    sumberData: 'Evaluasi IPK Periode 2024, Transkrip Akademik',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Memenuhi standar kelulusan institusi',
    targetUnggul: 'Rerata IPK tinggi & merata pada seluruh lulusan',
    status: 'melampaui target unggul',
    realisasi: '97,01% lulusan periode 2024 meraih IPK > 3,0; capaian IKU.1.3 tercatat 142,9%.',
    catatan: 'Jaga objektivitas dan kesetaraan standar penilaian antar-semester serta antar-program studi.',
  },
  {
    id: 'IAPT-14-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 14,
    indikatorJudul: 'Capaian pembelajaran lulusan (IPK) dan keberhasilan studi mahasiswa',
    aspek: 'Kelulusan tepat waktu (PMTK) dan kelulusan pada batas toleransi (PK1.5MTK / PK2MTK)',
    sumberData: 'AMI Monev MTSK Feeder, Evaluasi Kohort & Tren Lulusan',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Sesuai ambang batas PMTK & PK1.5MTK/PK2MTK',
    targetUnggul: 'PMTK tinggi & PK1.5MTK/PK2MTK mendekati/mencapai 100%',
    status: 'mencapai target unggul',
    realisasi: 'PK2MTK mencapai 100% dan PK1.5MTK 98,48% pada rekap tren; namun kelulusan tepat waktu (≤8 semester) masih perlu ditingkatkan.',
    catatan: 'Percepat penyelesaian skripsi mahasiswa semester 7–8 agar kelulusan tepat waktu meningkat tanpa bergantung perpanjangan masa studi.',
  },
  {
    id: 'IAPT-14-C',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 14,
    indikatorJudul: 'Capaian pembelajaran lulusan (IPK) dan keberhasilan studi mahasiswa',
    aspek: 'Keberhasilan studi (PKS/PKMS) dan pengendalian mahasiswa keluar non-lulus (DO/mengundurkan diri)',
    sumberData: 'Evaluasi Kohort IAPS, Rekap Evaluasi Kuantitatif & Pertahun',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Tingkat putus studi terkendali',
    targetUnggul: 'Tingkat keberhasilan studi sangat tinggi & putus studi minimal',
    status: 'Tidak mencapai target',
    realisasi: 'PKS agregat pada rekap kohort tercatat 34,67% karena terdapat mahasiswa keluar non-lulus/mutasi/mangkir pada beberapa angkatan.',
    catatan: 'Lakukan intervensi dini terhadap mahasiswa pasif/mangkir dan verifikasi akurasi status mutasi/keluar di Feeder PD-Dikti.',
  },
  {
    id: 'IAPT-14-D',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 14,
    indikatorJudul: 'Capaian pembelajaran lulusan (IPK) dan keberhasilan studi mahasiswa',
    aspek: 'Rata-rata masa studi (RMS) lulusan',
    sumberData: 'AMI Monev MTSK Feeder, DB Kelulusan',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Sesuai batas maksimum masa studi program',
    targetUnggul: 'Rata-rata masa studi singkat & efisien',
    status: 'mencapai target terakreditasi',
    realisasi: 'Tren kelulusan Muqabalah & Munaqasyah TA 2021–2025 konsisten 100% lulus, dengan RMS masih dipengaruhi keterlambatan skripsi.',
    catatan: 'Monitoring progres bimbingan skripsi per bab tiap bulan untuk menekan rata-rata masa studi.',
  },
  {
    id: 'IAPT-15-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Keberhasilan lulusan (masa tunggu, kesesuaian bidang kerja, kepuasan pengguna, dan dampak)',
    aspek: 'Waktu tunggu lulusan mendapatkan pekerjaan / berkarya pertama',
    sumberData: 'Tracer Study, IKU.1.4',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Terukur melalui tracer study',
    targetUnggul: 'Masa tunggu singkat (< 6 bulan) dengan cakupan responden tinggi',
    status: 'mencapai target unggul',
    realisasi: 'IKU.1.4 serapan lulusan < 6 bulan mencapai 73,08% (melampaui target 60%).',
    catatan: 'Perluas partisipasi responden tracer study alumni lintas angkatan dan daerah.',
  },
  {
    id: 'IAPT-15-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Keberhasilan lulusan (masa tunggu, kesesuaian bidang kerja, kepuasan pengguna, dan dampak)',
    aspek: 'Kesesuaian bidang kerja / profesi lulusan dengan kompetensi keilmuan',
    sumberData: 'Tracer Study, Profil Alumni',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Sebagian besar bekerja/berkarya relevan',
    targetUnggul: 'Kesesuaian bidang kerja tinggi pada sektor pendidikan, dakwah, & profesi',
    status: 'mencapai target unggul',
    realisasi: 'Lulusan berkiprah sebagai pendidik, dai, pengurus pesantren, dan praktisi hukum/bahasa Arab sesuai profil.',
    catatan: 'Dokumentasikan data kesesuaian bidang kerja secara terstruktur pada sistem tracer study.',
  },
  {
    id: 'IAPT-15-C',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Keberhasilan lulusan (masa tunggu, kesesuaian bidang kerja, kepuasan pengguna, dan dampak)',
    aspek: 'Tingkat kepuasan pengguna lulusan terhadap kompetensi, etika, dan profesionalitas lulusan',
    sumberData: 'Survei Kepuasan Pengguna Lulusan',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Survei kepuasan pengguna dilaksanakan',
    targetUnggul: 'Kepuasan pengguna sangat tinggi (≥ 80% sangat baik/baik)',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pengguna lulusan mengapresiasi integritas, akhlak, dan penguasaan bahasa/keislaman lulusan.',
    catatan: 'Perbanyak instrumen umpan balik tertulis dari lembaga mitra/pesantren pengguna lulusan.',
  },
  {
    id: 'IAPT-15-D',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Keberhasilan lulusan (masa tunggu, kesesuaian bidang kerja, kepuasan pengguna, dan dampak)',
    aspek: 'Rekognisi dan reputasi lulusan di masyarakat dan dunia kerja',
    sumberData: 'Portofolio Alumni, Rekognisi Institusi/Lulusan',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Terdapat testimoni/rekognisi lulusan',
    targetUnggul: 'Lulusan menjadi rujukan/teladan di masyarakat & jejaring nasional/internasional',
    status: 'mencapai target terakreditasi',
    realisasi: 'Lulusan aktif di lembaga pendidikan Islam, pesantren, dan kegiatan dakwah/kemasyarakatan.',
    catatan: 'Bangun basis data jejaring alumni dan publikasikan kisah sukses alumni secara berkala.',
  },
  {
    id: 'IAPT-15-E',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Keberhasilan lulusan (masa tunggu, kesesuaian bidang kerja, kepuasan pengguna, dan dampak)',
    aspek: 'Kontribusi lulusan terhadap pengembangan ilmu pengetahuan, dakwah, dan kesejahteraan umat',
    sumberData: 'Laporan Tracer Study & Dampak Sosial',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Teridentifikasi peran sosial lulusan',
    targetUnggul: 'Dampak nyata & terukur pada pemberdayaan masyarakat dan keislaman',
    status: 'mencapai target terakreditasi',
    realisasi: "Lulusan berperan dalam pengajaran Al-Qur'an, bahasa Arab, dan pelayanan keagamaan di masyarakat.",
    catatan: 'Ukur dampak sosial lulusan secara berkala melalui indikator dampak pada instrumen tracer study.',
  },
  {
    id: 'IAPT-15-F',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Keberhasilan lulusan (masa tunggu, kesesuaian bidang kerja, kepuasan pengguna, dan dampak)',
    aspek: 'Keberlanjutan studi lanjut dan pengembangan kompetensi profesional berkelanjutan alumni',
    sumberData: 'Data Alumni Lanjut Studi & Pengembangan Profesi',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Tercatat alumni melanjutkan studi/pelatihan',
    targetUnggul: 'Persentase tinggi melanjutkan studi/sertifikasi profesi & berkontribusi bagi almamater',
    status: 'mencapai target terakreditasi',
    realisasi: 'Sejumlah alumni melanjutkan pendidikan dan pengabdian profesi di berbagai lembaga.',
    catatan: 'Kelola ikatan alumni secara sistematis untuk mendukung tracer study, magang, dan donasi/kemitraan.',
  },

  // --- KLASTER 3: RELEVANSI PENELITIAN (Indikator 16-19) ---
  {
    id: 'IAPT-16-A',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 16,
    indikatorJudul: 'Kualitas masukan penelitian (kebijakan, roadmap, pendanaan, dan sarana pendukung)',
    aspek: 'Arah kebijakan dan Roadmap penelitian institusi yang selaras dengan visi misi dan keilmuan',
    sumberData: 'RIP / Roadmap Penelitian, Panduan Penelitian LPPM',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Roadmap penelitian tersedia & diterapkan',
    targetUnggul: 'Roadmap mutakhir, terintegrasi keilmuan & diferensiasi misi, serta didanai memadai',
    status: 'mencapai target terakreditasi',
    realisasi: 'LPPM memiliki kerangka panduan penelitian serta skema riset internal & kolaboratif.',
    catatan: 'Pastikan seluruh proposal penelitian dosen dan mahasiswa selaras dengan peta jalan (roadmap) penelitian.',
  },
  {
    id: 'IAPT-16-B',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 16,
    indikatorJudul: 'Kualitas masukan penelitian (kebijakan, roadmap, pendanaan, dan sarana pendukung)',
    aspek: 'Alokasi dana penelitian dan dukungan fasilitas/sumber daya riset',
    sumberData: 'RKAT, Laporan Keuangan LPPM, Fasilitas Riset',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Dana & fasilitas riset tersedia',
    targetUnggul: 'Pendanaan kompetitif/meningkat & akses jurnal/referensi/perangkat riset lengkap',
    status: 'mencapai target terakreditasi',
    realisasi: 'Dukungan anggaran dan pembinaan penelitian tersedia melalui LPPM.',
    catatan: 'Tingkatkan porsi dana riset dan fasilitasi akses publikasi/ISBN.',
  },
  {
    id: 'IAPT-17-A',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 17,
    indikatorJudul: 'Proses penelitian (seleksi proposal, etika penelitian, monev, dan keterlibatan mahasiswa)',
    aspek: 'Mekanisme seleksi/review proposal, kepatuhan etika penelitian & anti-plagiarisme, serta monev pelaksanaan',
    sumberData: 'Form Review Proposal, Hasil Uji Similarity, Laporan Monev LPPM',
    sasaran: 'Proses',
    targetTerakreditasi: 'Seleksi, etika, & monev berjalan',
    targetUnggul: 'Review sejawat ketat, kepatuhan etika/anti-plagiasi 100%, & monev tuntas',
    status: 'mencapai target terakreditasi',
    realisasi: 'LPPM melaksanakan pembinaan, review, dan pemantauan pelaksanaan penelitian dosen.',
    catatan: 'Terapkan cek kemiripan (similarity) dan reviu etika secara konsisten pada seluruh proposal dan naskah akhir.',
  },
  {
    id: 'IAPT-17-B',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 17,
    indikatorJudul: 'Proses penelitian (seleksi proposal, etika penelitian, monev, dan keterlibatan mahasiswa)',
    aspek: 'Keterlibatan mahasiswa dalam penelitian dosen dan integrasi hasil riset ke pembelajaran',
    sumberData: 'Rekap Riset Kolaboratif Dosen–Mahasiswa, RPS, IKU.2.4',
    sasaran: 'Proses',
    targetTerakreditasi: 'Mahasiswa dilibatkan dalam riset dosen',
    targetUnggul: 'Keterlibatan mahasiswa tinggi & hasil riset terintegrasi luas ke RPS/tugas akhir',
    status: 'melampaui target unggul',
    realisasi: 'IKU.2.4 riset kolaboratif dosen–mahasiswa mencapai 50% (melampaui target 15%).',
    catatan: 'Pertahankan kolaborasi riset dosen–mahasiswa dan dokumentasikan integrasinya ke dalam RPS/bahan ajar.',
  },
  {
    id: 'IAPT-18-A',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 18,
    indikatorJudul: 'Luaran penelitian (publikasi ilmiah, buku/tahqiq, dan kekayaan intelektual)',
    aspek: 'Publikasi ilmiah dosen dan mahasiswa pada jurnal bereputasi (SINTA / internasional)',
    sumberData: 'Repositori Publikasi, SINTA/OJS, IKU.2.2 & IKU.2.5',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Terdapat publikasi ilmiah terkelola',
    targetUnggul: 'Produktivitas & sitasi tinggi pada jurnal bereputasi SINTA 1–2 / internasional',
    status: 'mencapai target terakreditasi',
    realisasi: 'IKU.2.5 penulis pertama SINTA 2/int. 7,14% (target 5%) & IKU.2.6 karya mahasiswa 10,71% (target 5%) tercapai; IKU.2.2 SINTA 2 tercatat 9,52% (target 10%).',
    catatan: 'Dorong percepatan publikasi bereputasi SINTA 2 ke atas melalui coaching clinic dan pendampingan submit.',
  },
  {
    id: 'IAPT-18-B',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 18,
    indikatorJudul: 'Luaran penelitian (publikasi ilmiah, buku/tahqiq, dan kekayaan intelektual)',
    aspek: 'Penerbitan buku ajar/monograf/karya tahqiq naskah ber-ISBN dan perolehan HKI/paten',
    sumberData: 'Sertifikat ISBN/HKI, Laporan LPPM, IKU.2.3',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Terdapat produk buku/karya tulis/HKI',
    targetUnggul: 'Produktivitas buku ajar/tahqiq ISBN & HKI tinggi dan dimanfaatkan luas',
    status: 'Tidak mencapai target',
    realisasi: 'IKU.2.3 karya tahqiq naskah atau buku ajar ber-ISBN per tahun tercatat 0 dari target 2.',
    catatan: 'Fasilitasi penyusunan & penerbitan buku ajar serta tahqiq naskah/kitab turats ber-ISBN bagi dosen.',
  },
  {
    id: 'IAPT-19-A',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 19,
    indikatorJudul: 'Dampak penelitian terhadap pengembangan keilmuan, kebijakan, dan masyarakat',
    aspek: 'Pemanfaatan hasil penelitian dalam pengembangan kurikulum, inovasi, dan rujukan keilmuan',
    sumberData: 'Laporan Dampak Riset, Dokumen Kurikulum/Kebijakan',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Hasil riset dimanfaatkan di lingkungan internal',
    targetUnggul: 'Dampak luas pada keilmuan, inovasi pendidikan/keislaman, & pemangku kepentingan',
    status: 'mencapai target terakreditasi',
    realisasi: 'Hasil riset dan kajian keislaman mendukung pengembangan bahan ajar dan diskusi akademik.',
    catatan: 'Susun rekam jejak pemanfaatan dan sitasi/dampak riset secara berkala.',
  },
  {
    id: 'IAPT-19-B',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 19,
    indikatorJudul: 'Dampak penelitian terhadap pengembangan keilmuan, kebijakan, dan masyarakat',
    aspek: 'Kontribusi riset terhadap pemecahan masalah sosial, pesantren, dan pembangunan berkelanjutan',
    sumberData: 'Laporan LPPM, Kerja Sama Mitra',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Terdapat riset yang menjawab isu lokal/keislaman',
    targetUnggul: 'Solusi aplikatif & berkelanjutan yang diadopsi masyarakat/mitra',
    status: 'mencapai target terakreditasi',
    realisasi: 'Riset mengangkat isu pendidikan Islam, bahasa Arab, hukum keluarga Islam, dan kehidupan pesantren.',
    catatan: 'Hubungkan lebih erat topik penelitian dengan kebutuhan mitra PkM dan isu aktual masyarakat.',
  },

  // --- KLASTER 4: RELEVANSI PkM (Indikator 20-23) ---
  {
    id: 'IAPT-20-A',
    klaster: 'Relevansi PkM',
    indikatorNo: 20,
    indikatorJudul: 'Kualitas masukan PkM (roadmap, pemetaan kebutuhan mitra, pendanaan, dan sarana)',
    aspek: 'Roadmap PkM dan asesmen kebutuhan masyarakat/pesantren/mitra berbasis kepakaran institusi',
    sumberData: 'RIPkM / Roadmap PkM, Proposal PkM, FGD/Asesmen Mitra',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Roadmap & identifikasi kebutuhan mitra tersedia',
    targetUnggul: 'Roadmap terintegrasi riset & kebutuhan mitra, serta pendanaan memadai',
    status: 'mencapai target terakreditasi',
    realisasi: 'Program PkM diarahkan pada pemberdayaan masyarakat, dakwah, dan pembinaan keagamaan.',
    catatan: 'Lengkapi setiap proposal PkM dengan analisis kebutuhan mitra dan peta jalan PkM.',
  },
  {
    id: 'IAPT-20-B',
    klaster: 'Relevansi PkM',
    indikatorNo: 20,
    indikatorJudul: 'Kualitas masukan PkM (roadmap, pemetaan kebutuhan mitra, pendanaan, dan sarana)',
    aspek: 'Ketersediaan anggaran dan dukungan sarana pendukung kegiatan PkM',
    sumberData: 'RKAT, Realisasi Anggaran LPPM',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Dana PkM tersedia untuk program rutin',
    targetUnggul: 'Pendanaan memadai, berkelanjutan, & didukung kemitraan eksternal',
    status: 'mencapai target terakreditasi',
    realisasi: 'Anggaran PkM dialokasikan untuk mendukung kegiatan pengabdian dosen dan mahasiswa.',
    catatan: 'Jaga ketertiban administrasi keuangan dan perluas dukungan mitra.',
  },
  {
    id: 'IAPT-21-A',
    klaster: 'Relevansi PkM',
    indikatorNo: 21,
    indikatorJudul: 'Proses pelaksanaan PkM (partisipasi dosen/mahasiswa, kemitraan, dan monev)',
    aspek: 'Keterlibatan dosen dan mahasiswa dalam pelaksanaan PkM tepat sasaran',
    sumberData: 'Laporan PkM LPPM, SK Pelaksana/DPL, IKU.3.3',
    sasaran: 'Proses',
    targetTerakreditasi: 'Dosen & mahasiswa terlibat dalam PkM',
    targetUnggul: 'Partisipasi tinggi, terstruktur, & tepat sasaran sesuai kepakaran',
    status: 'melampaui target unggul',
    realisasi: 'IKU.3.3 dosen melaksanakan PkM tepat sasaran per tahun mencapai 86,67% (melampaui target 80%).',
    catatan: 'Pertahankan ketepatan sasaran dan dokumentasi logbook kegiatan lapangan.',
  },
  {
    id: 'IAPT-21-B',
    klaster: 'Relevansi PkM',
    indikatorNo: 21,
    indikatorJudul: 'Proses pelaksanaan PkM (partisipasi dosen/mahasiswa, kemitraan, dan monev)',
    aspek: 'Monitoring, evaluasi, dan keberlanjutan pendampingan pada mitra binaan',
    sumberData: 'Laporan Monev PkM, MoA/IA Mitra Binaan, IKU.3.1',
    sasaran: 'Proses',
    targetTerakreditasi: 'Monev PkM dilakukan & mitra binaan berjalan',
    targetUnggul: 'Monev berkala tuntas & program desa/komunitas binaan berkesinambungan',
    status: 'melampaui target unggul',
    realisasi: 'IKU.3.1 program Desa Binaan / Pusat Dakwah Terpadu aktif mencapai 3 program (300% dari target 1).',
    catatan: 'Perkuat dokumentasi MoA/IA dan kesinambungan program lintas periode.',
  },
  {
    id: 'IAPT-22-A',
    klaster: 'Relevansi PkM',
    indikatorNo: 22,
    indikatorJudul: 'Luaran PkM (peningkatan kapasitas/kemandirian mitra, publikasi/lisensi terbuka, dan HKI)',
    aspek: 'Peningkatan kapasitas, kemandirian, dan keberdayaan masyarakat/mitra sasaran',
    sumberData: 'Laporan Capaian Luaran PkM, Testimoni Mitra',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Terdapat peningkatan pengetahuan/keterampilan mitra',
    targetUnggul: 'Kemandirian mitra terukur & produk/model pemberdayaan terdokumentasi',
    status: 'mencapai target unggul',
    realisasi: 'Program pembinaan masyarakat, keagamaan, dan pendidikan memberikan manfaat langsung bagi mitra.',
    catatan: 'Dokumentasikan indikator perubahan/kemandirian mitra sebelum dan sesudah program.',
  },
  {
    id: 'IAPT-22-B',
    klaster: 'Relevansi PkM',
    indikatorNo: 22,
    indikatorJudul: 'Luaran PkM (peningkatan kapasitas/kemandirian mitra, publikasi/lisensi terbuka, dan HKI)',
    aspek: 'Publikasi ilmiah PkM, modul/panduan berlisensi terbuka, atau HKI/karya terapan',
    sumberData: 'Jurnal PkM, Repositori Open Access, Modul/HKI',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Terdapat publikasi/dokumentasi hasil PkM',
    targetUnggul: 'Publikasi/modul berlisensi terbuka & luaran terapan terpublikasi luas',
    status: 'mencapai target terakreditasi',
    realisasi: 'Kegiatan PkM didokumentasikan dalam laporan LPPM dan diseminasi kegiatan.',
    catatan: 'Tingkatkan publikasi artikel pengabdian dan unggah modul/panduan berlisensi terbuka ke repositori.',
  },
  {
    id: 'IAPT-23-A',
    klaster: 'Relevansi PkM',
    indikatorNo: 23,
    indikatorJudul: 'Dampak PkM dan tingkat kepuasan masyarakat/mitra',
    aspek: 'Tingkat kepuasan masyarakat/mitra terhadap pelaksanaan dan hasil PkM',
    sumberData: 'Survei Kepuasan Masyarakat/Mitra PkM, IKU.3.2',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Survei kepuasan mitra dilaksanakan',
    targetUnggul: 'Tingkat kepuasan sangat tinggi (≥ 85%)',
    status: 'melampaui target unggul',
    realisasi: 'IKU.3.2 tingkat kepuasan masyarakat terhadap PkM mencapai 93,75% (melampaui target 75%).',
    catatan: 'Jaga kualitas pelayanan dan responsivitas tim PkM terhadap kebutuhan mitra.',
  },
  {
    id: 'IAPT-23-B',
    klaster: 'Relevansi PkM',
    indikatorNo: 23,
    indikatorJudul: 'Dampak PkM dan tingkat kepuasan masyarakat/mitra',
    aspek: 'Dampak sosial, keagamaan, ekonomi, dan kemandirian komunitas binaan jangka menengah',
    sumberData: 'Evaluasi Dampak Sosial PkM',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Dampak positif teramati pada mitra',
    targetUnggul: 'Dampak jangka panjang terukur & direplikasi oleh komunitas lain',
    status: 'mencapai target terakreditasi',
    realisasi: 'Kegiatan dakwah dan pembinaan keislaman memperkuat kohesi sosial dan literasi keagamaan.',
    catatan: 'Lakukan evaluasi dampak pasca-kegiatan secara periodik untuk memperkuat bukti borang.',
  },

  // --- KLASTER 5: AKUNTABILITAS (Indikator 24-35) ---
  {
    id: 'IAPT-24-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 24,
    indikatorJudul: 'Tata pamong, struktur organisasi, dan kejelasan tugas pokok dan fungsi (tupoksi)',
    aspek: 'Kelengkapan regulasi tata pamong (Statuta, OTK) dan kejelasan tupoksi unit pengelola',
    sumberData: 'Statuta, OTK, SK Pengangkatan Pimpinan & Unit',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Statuta, OTK, & tupoksi tersedia',
    targetUnggul: 'Tata pamong kredibel, transparan, akuntabel, adil, & responsif',
    status: 'mencapai target terakreditasi',
    realisasi: "Statuta dan struktur pimpinan/unit STAI Imam Syafi'i berjalan.",
    catatan: 'Mutakhirkan struktur LPM (tambah bagian/koordinator Manajemen Risiko) dan pastikan konsistensi tanggal SK.',
  },
  {
    id: 'IAPT-25-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 25,
    indikatorJudul: 'Kepemimpinan operasional, organisasional, dan publik pimpinan institusi',
    aspek: 'Efektivitas kepemimpinan pimpinan dalam menggerakkan tridharma, tata kelola, dan reputasi publik',
    sumberData: 'Laporan Tahunan Pimpinan, Keputusan Kebijakan',
    sasaran: 'Proses',
    targetTerakreditasi: 'Kepemimpinan berjalan sesuai kewenangan',
    targetUnggul: 'Kepemimpinan visioner, kolaboratif, & berdampak luas pada mutu/citra',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pimpinan mengarahkan kebijakan mutu, pembinaan kepesantrenan, dan pelaksanaan RTM.',
    catatan: 'Perkuat eksekusi tindak lanjut RTM dan pencapaian IKU yang masih di bawah target.',
  },
  {
    id: 'IAPT-26-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 26,
    indikatorJudul: 'Sistem manajemen risiko, pengendalian internal, dan integritas kelembagaan',
    aspek: 'Penerapan manajemen risiko, pengendalian internal, dan mekanisme pengaduan/integritas',
    sumberData: 'Risk Register, Peta Risiko, Kebijakan Integritas/WBS',
    sasaran: 'Proses',
    targetTerakreditasi: 'Pengendalian internal & etika berjalan',
    targetUnggul: 'Manajemen risiko terintegrasi lintas unit & budaya integritas kuat',
    status: 'mencapai target terakreditasi',
    realisasi: 'Risk Register 2025, Peta Risiko, dan kerangka SPMI berbasis risiko telah disusun.',
    catatan: 'Tetapkan unit/koordinator Manajemen Risiko di LPM dan aktifkan pemantauan risiko rutin tiap unit.',
  },
  {
    id: 'IAPT-27-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 27,
    indikatorJudul: 'Pengelolaan keuangan, akuntansi, dan audit keuangan eksternal',
    aspek: 'Tertib anggaran, pelaporan keuangan, dan pelaksanaan audit keuangan eksternal (KAP)',
    sumberData: 'Laporan Keuangan, Bukti SPJ, Laporan Audit KAP, IKU.4.6',
    sasaran: 'Proses',
    targetTerakreditasi: 'Laporan keuangan tersusun & diaudit internal/yayasan',
    targetUnggul: 'Akuntabel, transparan, & meraih opini audit eksternal WTP',
    status: 'Tidak mencapai target',
    realisasi: 'IKU.4.6 audit keuangan eksternal KAP opini WTP tercatat 0 dari target 1 pada evaluasi Renop 2025.',
    catatan: 'Siapkan standar akuntansi, kelengkapan bukti dukung/SPJ, dan rencana audit eksternal KAP.',
  },
  {
    id: 'IAPT-28-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 28,
    indikatorJudul: 'Sistem informasi manajemen, tata kelola data, dan keamanan informasi',
    aspek: 'Ketersediaan, integrasi, dan pemanfaatan sistem informasi akademik & administrasi',
    sumberData: 'SIAKAD, Feeder PD-Dikti, Repositori SPMI, IKU.1.2',
    sasaran: 'Proses',
    targetTerakreditasi: 'Sistem informasi beroperasi mendukung layanan',
    targetUnggul: 'Terintegrasi, andal, aman (backup & akses terkendali), & dimanfaatkan luas',
    status: 'Tidak mencapai target',
    realisasi: 'IKU.1.2 layanan administrasi via SIAKAD tercatat 62,5% dari target 80%; sinkronisasi PD-Dikti masih ada anomali.',
    catatan: 'Tingkatkan pemanfaatan SIAKAD untuk KHS/kelulusan, perbaiki anomali data, dan jalankan backup/keamanan data rutin.',
  },
  {
    id: 'IAPT-29-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 29,
    indikatorJudul: 'Pengelolaan kerja sama dalam dan luar negeri yang relevan dan produktif',
    aspek: 'Keterlaksanaan dan kebermanfaatan kerja sama (MoU / MoA / IA) bagi tridharma dan SDM',
    sumberData: 'Dokumen MoU/MoA/IA, Laporan Kegiatan Kerja Sama, IKU.4.4',
    sasaran: 'Proses',
    targetTerakreditasi: 'Memiliki kerja sama aktif',
    targetUnggul: 'Kerja sama produktif, terdokumentasi dengan IA/implementasi nyata, & berkelanjutan',
    status: 'mencapai target terakreditasi',
    realisasi: 'IKU.4.4 MoU/MoA aktif terimplementasi mencapai 3 kegiatan nyata.',
    catatan: 'Lengkapi arsip MoA/IA dan bukti realisasi kegiatan pada setiap kerja sama.',
  },
  {
    id: 'IAPT-30-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 30,
    indikatorJudul: 'Pengelolaan kemahasiswaan, layanan mahasiswa, dan pembinaan karakter',
    aspek: 'Layanan kemahasiswaan, beasiswa/bantuan, organisasi kemahasiswaan, dan pembinaan asrama',
    sumberData: 'Data Kemahasiswaan, Buku Mutabaah, Program Asrama',
    sasaran: 'Proses',
    targetTerakreditasi: 'Layanan & pembinaan mahasiswa berjalan',
    targetUnggul: 'Layanan prima, pembinaan karakter terintegrasi, & prestasi mahasiswa menonjol',
    status: 'mencapai target unggul',
    realisasi: 'Pembinaan asrama, tahfidz, bahasa Arab, dan disiplin ibadah berjalan terstruktur dengan capaian tinggi.',
    catatan: 'Perkuat pencatatan prestasi akademik/non-akademik mahasiswa dan layanan administrasi terpadu.',
  },
  {
    id: 'IAPT-31-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 31,
    indikatorJudul: 'Pengelolaan unit usaha dan kemandirian finansial institusi',
    aspek: 'Pengelolaan unit usaha/bisnis institusi dan kontribusinya terhadap pendanaan',
    sumberData: 'Laporan Unit Usaha, Realisasi Pendapatan Non-SPP, IKU.4.3',
    sasaran: 'Proses',
    targetTerakreditasi: 'Unit usaha beroperasi & melapor',
    targetUnggul: 'Unit usaha sehat, profesional, & berkontribusi signifikan pada kemandirian dana',
    status: 'mencapai target terakreditasi',
    realisasi: 'IKU.4.3 unit usaha kampus aktif (1 unit) berkontribusi pada pendapatan internal.',
    catatan: 'Susun laporan keuangan unit usaha terpisah yang rapi dan kembangkan skala usaha secara terukur.',
  },
  {
    id: 'IAPT-32-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 32,
    indikatorJudul: 'Kualitas layanan administrasi akademik dan umum',
    aspek: 'Kecepatan, ketepatan, dan kemudahan layanan administrasi bagi mahasiswa, dosen, dan pihak eksternal',
    sumberData: 'SOP Layanan, Survei Kepuasan Layanan, SIAKAD',
    sasaran: 'Proses',
    targetTerakreditasi: 'SOP layanan tersedia & dijalankan',
    targetUnggul: 'Layanan cepat, digital, terstandar SLA, & kepuasan pengguna tinggi',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pelayanan administrasi akademik berjalan; penggunaan SIAKAD mencapai 62,5% (target 80%).',
    catatan: 'Dorong digitalisasi penuh proses akademik dan survei kepuasan layanan secara berkala.',
  },
  {
    id: 'IAPT-33-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 33,
    indikatorJudul: 'Ketercapaian sasaran strategis dan Indikator Kinerja Utama (IKU) institusi',
    aspek: 'Tingkat ketercapaian target IKU Renstra/Renop institusi',
    sumberData: 'Evaluasi Renop 2025, Matriks IKU',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Sebagian besar IKU tercapai',
    targetUnggul: 'Mayoritas besar IKU tercapai/melampaui target secara konsisten',
    status: 'mencapai target terakreditasi',
    realisasi: 'Evaluasi Renop 2025: 12 IKU melampaui, 6 tercapai, 9 belum tercapai (studi lanjut S3, LK, audit KAP, microteaching, PAK, MBKM, buku ISBN).',
    catatan: 'Fokuskan sumber daya dan anggaran tahun berikutnya pada 9 IKU yang belum tercapai.',
  },
  {
    id: 'IAPT-34-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 34,
    indikatorJudul: 'Akuntabilitas publik dan keterbukaan informasi institusi',
    aspek: 'Keterbukaan informasi publik, pelaporan kinerja, dan pertanggungjawaban kepada pemangku kepentingan',
    sumberData: 'Website Institusi, Laporan Tahunan, Publikasi Kebijakan',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Informasi pokok tersedia & dapat diakses',
    targetUnggul: 'Transparan, mutakhir, mudah diakses publik, & akuntabel secara berkala',
    status: 'mencapai target terakreditasi',
    realisasi: 'Informasi profil, program studi, dan kegiatan institusi dipublikasikan kepada sivitas dan masyarakat.',
    catatan: 'Mutakhirkan informasi publik, kalender akademik, dan dokumen kebijakan secara berkala.',
  },
  {
    id: 'IAPT-35-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 35,
    indikatorJudul: 'Kepercayaan pemangku kepentingan dan reputasi akuntabilitas institusi',
    aspek: 'Tingkat kepercayaan pemangku kepentingan internal & eksternal terhadap tata kelola institusi',
    sumberData: 'Survei Pemangku Kepentingan, Rekap Umpan Balik',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Terdapat pengukuran kepuasan/kepercayaan',
    targetUnggul: 'Kepercayaan pemangku kepentingan sangat tinggi & reputasi terjaga',
    status: 'mencapai target terakreditasi',
    realisasi: 'Kepercayaan masyarakat/pesantren dan kepuasan PkM (93,75%) menunjukkan reputasi positif.',
    catatan: 'Lakukan survei kepuasan pemangku kepentingan lintas kelompok secara rutin dan terdokumentasi.',
  },

  // --- KLASTER 6: DIFERENSIASI MISI (Indikator 36-39) ---
  {
    id: 'IAPT-36-A',
    klaster: 'Diferensiasi Misi',
    indikatorNo: 36,
    indikatorJudul: 'Perumusan dan kejelasan diferensiasi misi institusi',
    aspek: 'Kejelasan keunikan/kekhasan misi institusi yang membedakannya dengan perguruan tinggi lain',
    sumberData: 'VMTS, Statuta, Kebijakan SPMI, Standar Ciri Khas Kepesantrenan',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Kekhasan misi tertulis dalam dokumen institusi',
    targetUnggul: 'Diferensiasi misi tajam, otentik, & menjadi identitas utama institusi',
    status: 'mencapai target unggul',
    realisasi: "Diferensiasi misi STAI Imam Syafi'i berakar kuat pada tradisi keislaman & kepesantrenan (Aswaja/Syafi'i, tahfidz, bahasa Arab, kitab turats).",
    catatan: 'Pastikan konsistensi narasi diferensiasi misi pada seluruh dokumen strategis dan borang.',
  },
  {
    id: 'IAPT-37-A',
    klaster: 'Diferensiasi Misi',
    indikatorNo: 37,
    indikatorJudul: 'Penyelarasan tridharma dan tata kelola dengan diferensiasi misi',
    aspek: 'Penerjemahan diferensiasi misi ke dalam kurikulum, penelitian, PkM, pembinaan mahasiswa, dan SDM',
    sumberData: 'Kurikulum, RPS, Roadmap Riset/PkM, Tata Tertib Asrama',
    sasaran: 'Proses',
    targetTerakreditasi: 'Tercermin pada sebagian kegiatan tridharma/kemahasiswaan',
    targetUnggul: 'Terintegrasi sistemik pada seluruh tridharma, budaya akademik, & tata kelola',
    status: 'mencapai target unggul',
    realisasi: 'Program tahfidz, penguasaan bahasa Arab, kajian kitab turats, dan asrama terintegrasi dengan kehidupan kampus.',
    catatan: 'Kembangkan luaran riset & PkM yang semakin menonjolkan kekhasan (misalnya tahqiq naskah & literasi keislaman).',
  },
  {
    id: 'IAPT-38-A',
    klaster: 'Diferensiasi Misi',
    indikatorNo: 38,
    indikatorJudul: 'Capaian luaran khas sesuai diferensiasi misi institusi',
    aspek: 'Ketercapaian target luaran/indikator kekhasan institusi',
    sumberData: 'Rekap Tahfidz, Bahasa Arab, Kitab Turats, Kelulusan Muqabalah',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Capaian kekhasan memenuhi target dasar',
    targetUnggul: 'Capaian kekhasan sangat tinggi & melampaui target yang ditetapkan',
    status: 'melampaui target unggul',
    realisasi: 'Capaian bahasa Arab (90%), kitab turats (100%), tahfidz (100%), asrama (100%), dan kelulusan Muqabalah/Munaqasyah (100%) tinggi.',
    catatan: 'Pertahankan standar mutu kekhasan dan lengkapi dokumentasi tautan bukti (SK Muqabalah, SK Yudisium, draf ijazah).',
  },
  {
    id: 'IAPT-39-A',
    klaster: 'Diferensiasi Misi',
    indikatorNo: 39,
    indikatorJudul: 'Pengakuan dan dampak diferensiasi misi di masyarakat',
    aspek: 'Pengakuan masyarakat, pesantren, dan pemangku kepentingan atas keunikan misi institusi',
    sumberData: 'Rekognisi Eksternal, Kerja Sama, Tracer Study',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Diakui pada lingkup lokal/mitra',
    targetUnggul: 'Diakui luas sebagai rujukan keunggulan sesuai diferensiasi misi',
    status: 'mencapai target unggul',
    realisasi: "Masyarakat dan mitra mengenal STAI Imam Syafi'i atas penguatan tradisi keislaman, bahasa Arab, dan pembinaan karakter.",
    catatan: 'Dokumentasikan rekognisi eksternal dan dampak jangka panjang lulusan/mitra secara berkelanjutan.',
  },
];

const IAPTS_SEED_ITEMS: RawBanptSeed[] = [
  // --- KLASTER 1: BUDAYA MUTU (Butir 1-4) ---
  {
    id: 'IAPTS-01-A',
    klaster: 'Budaya Mutu',
    indikatorNo: 1,
    indikatorJudul: 'Implementasi SPMI di tingkat Program Studi (PPEPP)',
    aspek: 'Penetapan, pelaksanaan, evaluasi, pengendalian, dan peningkatan standar mutu di tingkat Program Studi',
    sumberData: 'Dokumen SPMI (Buku 1–4), Dokumen Mutu Prodi, RTM',
    sasaran: 'Proses',
    targetTerakreditasi: 'SPMI berjalan di Prodi dengan siklus PPEPP dasar',
    targetUnggul: 'Siklus PPEPP berjalan konsisten, berbasis risiko, & terdokumentasi baik',
    status: 'mencapai target terakreditasi',
    realisasi: 'Prodi menerapkan standar mutu dan mengikuti siklus AMI serta RTM bersama LPM.',
    catatan: 'Pastikan setiap Prodi memiliki Risk Register tingkat Prodi dan memantau tindak lanjut temuan AMI.',
  },
  {
    id: 'IAPTS-02-A',
    klaster: 'Budaya Mutu',
    indikatorNo: 2,
    indikatorJudul: 'Siklus PPEPP kurikulum Program Studi',
    aspek: 'Penetapan, pelaksanaan, evaluasi, pengendalian, dan peningkatan kurikulum OBE Prodi secara berkala',
    sumberData: 'Dokumen Kurikulum Prodi, RPS, Monev Pembelajaran, Berita Acara Peninjauan Kurikulum',
    sasaran: 'Proses',
    targetTerakreditasi: 'Kurikulum tersedia & dievaluasi periodik',
    targetUnggul: 'PPEPP kurikulum OBE berjalan sistematis melibatkan pemangku kepentingan & umpan balik lulusan',
    status: 'mencapai target terakreditasi',
    realisasi: 'Kurikulum OBE dan RPS mata kuliah disusun; evaluasi pembelajaran dan hasil studi dilakukan tiap semester.',
    catatan: 'Dokumentasikan berita acara evaluasi kurikulum dan tindak lanjut capaian CPMK/CPL.',
  },
  {
    id: 'IAPTS-03-A',
    klaster: 'Budaya Mutu',
    indikatorNo: 3,
    indikatorJudul: 'Pelaporan SPMI dan validasi data Program Studi pada PD-Dikti',
    aspek: 'Pelaporan data mahasiswa, dosen, kurikulum, dan kelulusan Prodi serta validitasnya di PD-Dikti',
    sumberData: 'Feeder PD-Dikti, SIAKAD, DB Mahasiswa & Kelulusan Prodi',
    sasaran: 'Proses',
    targetTerakreditasi: 'Pelaporan rutin & data utama Prodi tercatat',
    targetUnggul: '100% valid, sinkron antar-sistem, tanpa anomali, & tepat waktu',
    status: 'Tidak mencapai target',
    realisasi: 'Evaluasi data Prodi menemukan anomali tanggal masuk (11 baris), #VALUE! (1 baris), NIM ganda (4 pasang), & status lulus belum sync.',
    catatan: 'Segera selesaikan perbaikan data Prodi di SIAKAD/Feeder PD-Dikti dan lengkapi nilai 17 lulusan TA 2026.',
  },
  {
    id: 'IAPTS-04-A',
    klaster: 'Budaya Mutu',
    indikatorNo: 4,
    indikatorJudul: 'Pengakuan mutu dan peningkatan kinerja Program Studi',
    aspek: 'Status akreditasi, pencapaian indikator kinerja utama Prodi, dan perbaikan mutu berkelanjutan',
    sumberData: 'SK Akreditasi Prodi, Evaluasi Kinerja Prodi, Laporan AMI',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Terakreditasi & menunjukkan upaya peningkatan mutu',
    targetUnggul: 'Peringkat Unggul / kinerja melampaui standar dengan perbaikan berkelanjutan',
    status: 'mencapai target terakreditasi',
    realisasi: 'Prodi menjalankan evaluasi kinerja berkala (IPK, masa studi, BKD, luaran) dan menyusun RTL.',
    catatan: 'Tingkatkan kelulusan tepat waktu (PMTK), keberhasilan studi (PKS), dan publikasi/luaran Prodi.',
  },

  // --- KLASTER 2: RELEVANSI PENDIDIKAN (Butir 5-15) ---
  {
    id: 'IAPTS-05-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 5,
    indikatorJudul: 'Kurikulum Program Studi berbasis Outcome-Based Education (OBE)',
    aspek: 'Kesesuaian profil lulusan, CPL, struktur mata kuliah, dan keselarasan dengan KKNI/SN-Dikti',
    sumberData: 'Dokumen Kurikulum Prodi, Peta CPL–MK',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Kurikulum sesuai regulasi & memuat CPL',
    targetUnggul: 'Kurikulum OBE terstruktur, mutakhir, & CPL terukur jelas',
    status: 'mencapai target unggul',
    realisasi: 'Kurikulum Prodi disusun berbasis OBE dengan pemetaan CPL dan muatan keislaman/kepesantrenan.',
    catatan: 'Lakukan peninjauan berkala kesesuaian CPL dengan kebutuhan pengguna lulusan.',
  },
  {
    id: 'IAPTS-06-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 6,
    indikatorJudul: 'Kompetensi dan kecukupan dosen tetap penghitung rasio (DTPR)',
    aspek: 'Kualifikasi akademik S2/S3 dan kesesuaian bidang keahlian DTPR dengan bidang keilmuan Prodi',
    sumberData: 'Data DTPR, PDDIKTI, Ijazah & SK Penugasan',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Memenuhi jumlah & kualifikasi minimum DTPR',
    targetUnggul: 'Kecukupan DTPR kuat, bidang sesuai, & proporsi S3/pakar tinggi',
    status: 'mencapai target terakreditasi',
    realisasi: 'DTPR memenuhi kebutuhan penyelenggaraan Prodi; peningkatan kualifikasi S3 terus didorong.',
    catatan: 'Pantau kesesuaian homebase dan bidang keahlian DTPR pada data PD-Dikti.',
  },
  {
    id: 'IAPTS-06-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 6,
    indikatorJudul: 'Kompetensi dan kecukupan dosen tetap penghitung rasio (DTPR)',
    aspek: 'Rasio jumlah mahasiswa terhadap DTPR di Program Studi',
    sumberData: 'Rekap Mahasiswa Aktif & DTPR per Prodi',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Rasio mahasiswa : DTPR memenuhi batas regulasi',
    targetUnggul: 'Rasio ideal & mendukung interaksi akademik intensif',
    status: 'mencapai target terakreditasi',
    realisasi: 'Rasio DTPR terhadap mahasiswa berada dalam batas pengelolaan akademik Prodi.',
    catatan: 'Pastikan data mahasiswa aktif dan DTPR di Feeder PD-Dikti mutakhir agar rasio akurat.',
  },
  {
    id: 'IAPTS-07-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 7,
    indikatorJudul: 'Jabatan fungsional akademik (PDJA) dan sertifikasi pendidik (PDTT) DTPR',
    aspek: 'Persentase DTPR memiliki jabatan fungsional akademik (Asisten Ahli, Lektor, Lektor Kepala, GB)',
    sumberData: 'SK JFA DTPR, SISTER/PDDIKTI',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Sebagian DTPR memiliki jabatan akademik',
    targetUnggul: 'Proporsi tinggi DTPR ber-JFA Lektor/Lektor Kepala/Guru Besar',
    status: 'mencapai target terakreditasi',
    realisasi: 'DTPR memiliki jabatan fungsional akademik sesuai ketentuan dan berproses menuju jenjang lebih tinggi.',
    catatan: 'Dampingi pengajuan kenaikan jabatan akademik DTPR secara terencana.',
  },
  {
    id: 'IAPTS-07-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 7,
    indikatorJudul: 'Jabatan fungsional akademik (PDJA) dan sertifikasi pendidik (PDTT) DTPR',
    aspek: 'Persentase DTPR memiliki sertifikat pendidik dosen (PDTT / Serdos)',
    sumberData: 'Sertifikat Pendidik DTPR, IKU.1.5',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Terdapat DTPR tersertifikasi pendidik',
    targetUnggul: 'Proporsi DTPR tersertifikasi pendidik tinggi (≥ target unggul)',
    status: 'mencapai target unggul',
    realisasi: 'Capaian sertifikasi pendidik dosen (IKU.1.5 45,83% vs target 40%) melampaui ambang target.',
    catatan: 'Pertahankan tingkat kelulusan sertifikasi pendidik bagi DTPR yang memenuhi syarat.',
  },
  {
    id: 'IAPTS-08-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 8,
    indikatorJudul: 'Beban kerja dosen (EWMP / BKD) DTPR',
    aspek: 'Pemenuhan beban kerja (pendidikan, penelitian, PkM, penunjang) DTPR sesuai regulasi',
    sumberData: 'Rekap BKD/EWMP TA 2021–2025, SISTER',
    sasaran: 'Proses',
    targetTerakreditasi: 'EWMP/BKD DTPR memenuhi ketentuan',
    targetUnggul: 'EWMP/BKD ideal & seimbang antar-unsur tridharma secara konsisten',
    status: 'mencapai target terakreditasi',
    realisasi: 'Evaluasi beban kerja dosen (pengajaran, tugas tambahan, BKD) dilakukan secara berkala.',
    catatan: 'Pastikan pemerataan beban ngajar dan tugas tambahan agar tidak membebani satu pihak.',
  },
  {
    id: 'IAPTS-09-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 9,
    indikatorJudul: 'Kecukupan dan kualifikasi tenaga kependidikan pendukung Prodi',
    aspek: 'Ketersediaan dan kompetensi tenaga kependidikan yang melayani administrasi/pembelajaran Prodi',
    sumberData: 'Data Tendik, Uraian Tugas',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Tendik tersedia mendukung layanan Prodi',
    targetUnggul: 'Kompeten, responsif, & menguasai sistem administrasi/digital',
    status: 'mencapai target terakreditasi',
    realisasi: 'Tenaga kependidikan membantu administrasi akademik, kemahasiswaan, dan kelulusan Prodi.',
    catatan: 'Lakukan pelatihan berkala terkait ketertiban administrasi dan validitas data.',
  },
  {
    id: 'IAPTS-10-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 10,
    indikatorJudul: 'Sarana, prasarana, keselamatan/K3, dan pembiayaan pembelajaran Prodi',
    aspek: 'Ketersediaan ruang belajar, sumber pustaka/kitab, praktik/lab, K3, dan alokasi dana Prodi',
    sumberData: 'Inventaris Sarpras, RKAT/Anggaran Prodi, K3',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Sarpras & dana memadai untuk operasional Prodi',
    targetUnggul: 'Sarpras lengkap, aman/K3 terjaga, & pembiayaan mendukung inovasi pembelajaran',
    status: 'mencapai target terakreditasi',
    realisasi: 'Ruang pembelajaran, asrama, dan sumber belajar kepesantrenan tersedia; praktik microteaching masih 0%.',
    catatan: 'Selesaikan pemenuhan fasilitas praktik microteaching dan kelengkapan alat bantu ajar Prodi.',
  },
  {
    id: 'IAPTS-11-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 11,
    indikatorJudul: 'Pemanfaatan teknologi informasi dan komunikasi (TIK) dalam pembelajaran',
    aspek: 'Penggunaan sistem informasi akademik, media pembelajaran daring/digital, dan e-learning Prodi',
    sumberData: 'SIAKAD, LMS/Media Digital, RPS',
    sasaran: 'Proses',
    targetTerakreditasi: 'TIK digunakan dalam administrasi/pembelajaran',
    targetUnggul: 'TIK terintegrasi aktif dalam proses belajar, penilaian, & layanan mahasiswa',
    status: 'mencapai target terakreditasi',
    realisasi: 'Penggunaan media digital dan SIAKAD berjalan; penggunaan SIAKAD (IKU.1.2) mencapai 62,5% dari target 80%.',
    catatan: 'Tingkatkan pemanfaatan SIAKAD secara merata oleh dosen, tendik, dan mahasiswa Prodi.',
  },
  {
    id: 'IAPTS-12-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 12,
    indikatorJudul: 'Proses pembelajaran, RPS, fleksibilitas belajar, dan pembelajaran kolaboratif/MBKM',
    aspek: 'Kesesuaian pelaksanaan pembelajaran dengan RPS dan pemenuhan karakteristik proses pembelajaran',
    sumberData: 'RPS Prodi, Monev Pembelajaran, IKU.1.1',
    sasaran: 'Proses',
    targetTerakreditasi: 'RPS tersedia & pembelajaran berjalan',
    targetUnggul: '100% MK memiliki RPS OBE, pembelajaran interaktif/kolaboratif, & dimonitor rutin',
    status: 'melampaui target unggul',
    realisasi: 'RPS OBE terintegrasi SPMI (IKU.1.1) mencapai 100% (melampaui target 50%).',
    catatan: 'Pantau kesesuaian realisasi pertemuan dengan RPS dan efektivitas metode pembelajaran.',
  },
  {
    id: 'IAPTS-12-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 12,
    indikatorJudul: 'Proses pembelajaran, RPS, fleksibilitas belajar, dan pembelajaran kolaboratif/MBKM',
    aspek: 'Fleksibilitas bentuk pembelajaran, pengalaman lapangan/praktik, dan program MBKM',
    sumberData: 'Panduan Akademik, Laporan Praktik/MBKM, IKU.1.6 & IKU.1.8',
    sasaran: 'Proses',
    targetTerakreditasi: 'Terdapat bentuk pembelajaran praktik/lapangan',
    targetUnggul: 'Fleksibilitas tinggi, praktik/magang/MBKM terstruktur & diakui SKS-nya',
    status: 'Tidak mencapai target',
    realisasi: 'Praktik microteaching (IKU.1.6) dan MBKM luar Prodi ≥ 10 SKS (IKU.1.8) masih 0% pada rekap capaian.',
    catatan: 'Susun skema konversi/pelaksanaan MBKM dan jalankan jadwal praktik microteaching secara terukur.',
  },
  {
    id: 'IAPTS-13-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 13,
    indikatorJudul: 'Penilaian pembelajaran yang terukur, objektif, dan selaras CPMK/CPL',
    aspek: 'Instrumen penilaian, transparansi kriteria kelulusan, dan evaluasi ketercapaian CPMK/CPL',
    sumberData: 'Rubrik Penilaian, Rekap Nilai, Evaluasi CPMK/CPL',
    sasaran: 'Proses',
    targetTerakreditasi: 'Penilaian terdokumentasi & nilai tepat waktu',
    targetUnggul: 'Penilaian berbasis CPMK/CPL konsisten, transparan, & dianalisis per mata kuliah',
    status: 'mencapai target terakreditasi',
    realisasi: 'Evaluasi IPK dan ujian Muqabalah/Munaqasyah berjalan sesuai pedoman akademik Prodi.',
    catatan: 'Perkuat analisis ketercapaian CPMK per mata kuliah untuk perbaikan RPS semester berikutnya.',
  },
  {
    id: 'IAPTS-14-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 14,
    indikatorJudul: 'Efektivitas kinerja studi mahasiswa (IPK, masa studi, kelulusan tepat waktu, & keberhasilan studi)',
    aspek: 'Rata-rata IPK lulusan Program Studi',
    sumberData: 'Evaluasi IPK Periode 2024, Transkrip Lulusan',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Memenuhi batas kelulusan Prodi',
    targetUnggul: 'Rerata IPK tinggi & konsisten pada setiap angkatan lulusan',
    status: 'melampaui target unggul',
    realisasi: '97,01% lulusan periode 2024 memiliki IPK > 3,0 dengan capaian indikator melampaui target.',
    catatan: 'Pertahankan kualitas akademik dan ketepatan penginputan nilai akhir mahasiswa.',
  },
  {
    id: 'IAPTS-14-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 14,
    indikatorJudul: 'Efektivitas kinerja studi mahasiswa (IPK, masa studi, kelulusan tepat waktu, & keberhasilan studi)',
    aspek: 'Kelulusan tepat waktu (PMTK) dan kelulusan dalam batas toleransi (PK1.5MTK / PK2MTK)',
    sumberData: 'AMI Monev MTSK Feeder, Evaluasi Kohort & Tren Lulusan',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Sesuai standar kelulusan Prodi',
    targetUnggul: 'PMTK tinggi & PK1.5MTK/PK2MTK sangat tinggi',
    status: 'mencapai target unggul',
    realisasi: 'PK2MTK 100% dan PK1.5MTK 98,48% tercapai; kelulusan tepat waktu (≤8 semester) masih perlu dipercepat.',
    catatan: 'Percepat bimbingan skripsi mahasiswa angkatan akhir agar kelulusan tepat waktu meningkat.',
  },
  {
    id: 'IAPTS-14-C',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 14,
    indikatorJudul: 'Efektivitas kinerja studi mahasiswa (IPK, masa studi, kelulusan tepat waktu, & keberhasilan studi)',
    aspek: 'Keberhasilan studi (PKS/PKMS) dan rata-rata masa studi (RMS) mahasiswa Prodi',
    sumberData: 'Evaluasi Kohort IAPS, DB Kelulusan',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'PKS & RMS dalam batas wajar',
    targetUnggul: 'PKS tinggi & RMS singkat dengan mahasiswa keluar non-lulus minimal',
    status: 'Tidak mencapai target',
    realisasi: 'PKS agregat pada rekap kohort tercatat 34,67% karena mahasiswa keluar non-lulus/mangkir & keterlambatan skripsi.',
    catatan: 'Aktifkan bimbingan akademik ketat, deteksi dini mahasiswa pasif, dan percepatan penyelesaian tugas akhir.',
  },
  {
    id: 'IAPTS-14-D',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 14,
    indikatorJudul: 'Efektivitas kinerja studi mahasiswa (IPK, masa studi, kelulusan tepat waktu, & keberhasilan studi)',
    aspek: 'Kelengkapan dan akurasi data lulusan serta capaian ujian akhir/muqabalah/munaqasyah',
    sumberData: 'DB Kelulusan, Evaluasi Tren Lulusan Muqabalah & Munaqasyah',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Lulusan tercatat & memenuhi syarat kelulusan',
    targetUnggul: '100% lulusan memenuhi standar kompetensi akhir & data tervalidasi penuh',
    status: 'mencapai target terakreditasi',
    realisasi: 'Tren kelulusan Muqabalah & Munaqasyah TA 2021–2025 100% lulus; 17 lulusan TA 2026 masih proses input nilai.',
    catatan: 'Segera lengkapi input nilai Muqabalah & Munaqasyah 17 lulusan TA 2026 dan tautan SK/ijazah.',
  },
  {
    id: 'IAPTS-15-A',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Insersi Pendidikan Anti Korupsi (PAK) dan integritas akademik',
    aspek: 'Integrasi/insersi nilai dan materi Pendidikan Anti Korupsi (PAK) dalam pembelajaran/kurikulum Prodi',
    sumberData: 'Kurikulum/RPS, Materi PAK, IKU.1.7',
    sasaran: 'Proses',
    targetTerakreditasi: 'Nilai integritas/anti-korupsi ditanamkan',
    targetUnggul: 'Insersi PAK terstruktur (≥ 4 SKS / terintegrasi MK) & diukur pemahamannya',
    status: 'Tidak mencapai target',
    realisasi: 'IKU.1.7 sisipan materi PAK ≥ 4 SKS tercatat 0% pada rekap capaian.',
    catatan: 'Petakan dan masukkan materi/insersi PAK ke dalam RPS mata kuliah relevan atau modul pembinaan.',
  },
  {
    id: 'IAPTS-15-B',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Kepuasan pengguna lulusan terhadap lulusan Program Studi',
    aspek: 'Tingkat kepuasan pengguna lulusan (lembaga pendidikan, pesantren, instansi, masyarakat)',
    sumberData: 'Instrumen & Hasil Survei Pengguna Lulusan',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Survei kepuasan pengguna dilakukan',
    targetUnggul: 'Kepuasan pengguna sangat tinggi dengan umpan balik berkelanjutan',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pengguna lulusan menilai baik etika, kedisiplinan, dan kompetensi lulusan Prodi.',
    catatan: 'Perluas jumlah responden pengguna lulusan yang mengisi kuesioner secara terstruktur.',
  },
  {
    id: 'IAPTS-15-C',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Tren daya tarik calon mahasiswa dan keterserapan lulusan Program Studi',
    aspek: 'Tren animo/pendaftar dan mahasiswa baru yang mendaftar ulang di Prodi',
    sumberData: 'Data PMB Prodi, Rekap Tren Tahunan',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Peminat & mahasiswa baru tersedia',
    targetUnggul: 'Tren pendaftar & mahasiswa baru meningkat/stabil tinggi dan selektif',
    status: 'mencapai target terakreditasi',
    realisasi: 'Penerimaan mahasiswa baru Prodi berjalan setiap tahun akademik.',
    catatan: 'Perkuat promosi berbasis keunggulan akademik & kepesantrenan serta validitas data angkatan.',
  },
  {
    id: 'IAPTS-15-D',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Tren daya tarik calon mahasiswa dan keterserapan lulusan Program Studi',
    aspek: 'Waktu tunggu kerja (< 6 bulan) dan kesesuaian bidang kerja lulusan Prodi',
    sumberData: 'Tracer Study Prodi, IKU.1.4',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Data keterserapan lulusan dihimpun',
    targetUnggul: 'Keterserapan cepat (< 6 bulan) & kesesuaian bidang kerja tinggi',
    status: 'mencapai target unggul',
    realisasi: 'IKU.1.4 keterserapan lulusan < 6 bulan mencapai 73,08% (target 60%).',
    catatan: 'Tingkatkan cakupan pelacakan alumni (tracer study) dan rekam jejak kesesuaian profil kerja.',
  },
  {
    id: 'IAPTS-15-E',
    klaster: 'Relevansi Pendidikan',
    indikatorNo: 15,
    indikatorJudul: 'Tren daya tarik calon mahasiswa dan keterserapan lulusan Program Studi',
    aspek: 'Kiprah dan kontribusi lulusan Prodi di bidang keilmuan, profesi, dan masyarakat',
    sumberData: 'Tracer Study, Profil Alumni',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Lulusan berkarya di bidang relevan',
    targetUnggul: 'Lulusan berdaya saing tinggi & memberi kontribusi nyata di masyarakat/profesi',
    status: 'mencapai target terakreditasi',
    realisasi: 'Alumni berperan aktif pada lembaga pendidikan Islam, pesantren, dan layanan masyarakat.',
    catatan: 'Dokumentasikan pencapaian alumni dan jejaring kemitraan alumni dengan Prodi.',
  },

  // --- KLASTER 3: RELEVANSI PENELITIAN (Butir 16-19) ---
  {
    id: 'IAPTS-16-A',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 16,
    indikatorJudul: 'Penugasan dan standar masukan penelitian di Program Studi',
    aspek: 'Penugasan DTPR dalam penelitian, roadmap penelitian Prodi, dan ketersediaan dana/sumber daya',
    sumberData: 'Roadmap Penelitian, Proposal & Laporan Riset, Anggaran',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Terdapat penugasan riset & panduan',
    targetUnggul: 'Roadmap jelas, pendanaan memadai, & keterlibatan DTPR merata',
    status: 'mencapai target terakreditasi',
    realisasi: 'DTPR melaksanakan penelitian sesuai bidang keilmuan dan panduan LPPM.',
    catatan: 'Selaraskan topik penelitian DTPR dengan roadmap Prodi dan arah keilmuan.',
  },
  {
    id: 'IAPTS-16-B',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 16,
    indikatorJudul: 'Penugasan dan standar masukan penelitian di Program Studi',
    aspek: 'Kepatuhan etika penelitian, uji kemiripan/anti-plagiarisme, dan mutu proses riset',
    sumberData: 'Bukti Uji Similarity, Review Proposal/Laporan',
    sasaran: 'Proses',
    targetTerakreditasi: 'Etika & pencegahan plagiarisme diterapkan',
    targetUnggul: '100% riset memenuhi standar etika, anti-plagiarisme, & monev berkala',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pembinaan dan reviu penelitian dilakukan oleh LPPM dan Prodi.',
    catatan: 'Lampirkan bukti cek kemiripan dan reviu sejawat secara konsisten pada setiap riset.',
  },
  {
    id: 'IAPTS-17-A',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 17,
    indikatorJudul: 'Pemanfaatan sistem TIK untuk mendukung penelitian dan publikasi',
    aspek: 'Akses basis data ilmiah, jurnal elektronik/OJS, dan sistem manajemen penelitian',
    sumberData: 'OJS / Repositori / Perpustakaan Digital',
    sasaran: 'Proses',
    targetTerakreditasi: 'Tersedia fasilitas digital pendukung riset',
    targetUnggul: 'Sistem digital riset & publikasi aktif dimanfaatkan DTPR dan mahasiswa',
    status: 'mencapai target terakreditasi',
    realisasi: 'Sarana digital dan jurnal/repositori mendukung penulisan dan publikasi ilmiah.',
    catatan: 'Tingkatkan pemanfaatan referensi bereputasi dan pengelolaan arsip luaran riset.',
  },
  {
    id: 'IAPTS-17-B',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 17,
    indikatorJudul: 'Pemanfaatan sistem TIK untuk mendukung penelitian dan publikasi',
    aspek: 'Keterlibatan mahasiswa dalam penelitian DTPR dan integrasi hasil riset ke kurikulum/pembelajaran',
    sumberData: 'Data Penelitian Kolaboratif, RPS, Skripsi, IKU.2.4',
    sasaran: 'Proses',
    targetTerakreditasi: 'Mahasiswa terlibat riset & terhubung pembelajaran',
    targetUnggul: 'Keterlibatan mahasiswa tinggi & hasil riset terintegrasi ke RPS/tugas akhir',
    status: 'melampaui target unggul',
    realisasi: 'Riset kolaboratif dosen–mahasiswa (IKU.2.4 50% vs target 15%) melampaui target.',
    catatan: 'Pertahankan pelibatan mahasiswa dan cantumkan rujukan riset pada RPS mata kuliah.',
  },
  {
    id: 'IAPTS-18-A',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 18,
    indikatorJudul: 'Analisis luaran berlisensi terbuka dan tren publikasi ilmiah DTPR & mahasiswa',
    aspek: 'Publikasi ilmiah DTPR dan mahasiswa pada jurnal terakreditasi nasional (SINTA) / internasional',
    sumberData: 'Daftar Publikasi DTPR & Mahasiswa, IKU.2.2 & IKU.2.5',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Terdapat publikasi ilmiah',
    targetUnggul: 'Tren publikasi meningkat & bereputasi (SINTA 1–2 / internasional)',
    status: 'mencapai target terakreditasi',
    realisasi: 'IKU.2.5 penulis pertama SINTA 2/int. (7,14% vs 5%) & IKU.2.6 karya mahasiswa (10,71% vs 5%) tercapai; IKU.2.2 SINTA 2 (9,52% vs 10%).',
    catatan: 'Dorong peningkatan publikasi SINTA 2+ secara berkelanjutan bagi DTPR.',
  },
  {
    id: 'IAPTS-18-B',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 18,
    indikatorJudul: 'Analisis luaran berlisensi terbuka dan tren publikasi ilmiah DTPR & mahasiswa',
    aspek: 'Luaran berlisensi terbuka, buku ajar/tahqiq ber-ISBN, atau HKI yang dihasilkan',
    sumberData: 'Dokumen Lisensi Terbuka, ISBN, HKI, IKU.2.3',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Terdapat produk ilmiah/bahan ajar/karya',
    targetUnggul: 'Luaran terbuka/ISBN/HKI produktif & berdampak bagi pembelajaran/masyarakat',
    status: 'Tidak mencapai target',
    realisasi: 'IKU.2.3 buku ajar atau karya tahqiq naskah ber-ISBN masih 0 (target 2).',
    catatan: 'Fasilitasi penerbitan buku ajar/tahqiq ber-ISBN dan dokumentasi lisensi terbuka.',
  },
  {
    id: 'IAPTS-19-A',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 19,
    indikatorJudul: 'Produktivitas penelitian sesuai fokus diferensiasi misi Program Studi',
    aspek: 'Kesesuaian dan produktivitas penelitian dengan kekhasan/fokus keilmuan Prodi',
    sumberData: 'Rekap Judul & Luaran Riset Prodi',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Riset mencerminkan bidang Prodi',
    targetUnggul: 'Produktivitas tinggi & memperkuat identitas keilmuan/diferensiasi misi Prodi',
    status: 'mencapai target terakreditasi',
    realisasi: 'Penelitian Prodi mengangkat tema bahasa Arab, hukum keluarga Islam, pendidikan, dan keislaman.',
    catatan: 'Fokuskan payung penelitian Prodi agar lebih tajam pada kekhasan keilmuan dan diferensiasi misi.',
  },
  {
    id: 'IAPTS-19-B',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 19,
    indikatorJudul: 'Produktivitas penelitian sesuai fokus diferensiasi misi Program Studi',
    aspek: 'Sitasi / rujukan / pemanfaatan hasil penelitian Prodi',
    sumberData: 'Data Sitasi / Pemanfaatan Riset',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Terdapat pemanfaatan hasil riset',
    targetUnggul: 'Sitasi & pemanfaatan hasil riset tinggi dan berkelanjutan',
    status: 'mencapai target terakreditasi',
    realisasi: 'Hasil penelitian digunakan sebagai bahan diskusi ilmiah dan pengembangan materi ajar.',
    catatan: 'Catat sitasi, unduhan, dan penerapan hasil riset secara terstruktur.',
  },
  {
    id: 'IAPTS-19-C',
    klaster: 'Relevansi Penelitian',
    indikatorNo: 19,
    indikatorJudul: 'Produktivitas penelitian sesuai fokus diferensiasi misi Program Studi',
    aspek: 'Dampak penelitian Prodi terhadap pengembangan keilmuan dan masyarakat',
    sumberData: 'Laporan Kinerja Prodi & LPPM',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Dampak awal teridentifikasi',
    targetUnggul: 'Dampak akademik & sosial nyata serta terukur',
    status: 'mencapai target terakreditasi',
    realisasi: 'Kajian keilmuan Prodi mendukung penguatan literasi dan pengabdian keagamaan.',
    catatan: 'Perkuat keterkaitan riset dengan program PkM dan evaluasi dampaknya.',
  },

  // --- KLASTER 4: RELEVANSI PkM (Butir 20-23) ---
  {
    id: 'IAPTS-20-A',
    klaster: 'Relevansi PkM',
    indikatorNo: 20,
    indikatorJudul: 'Penugasan dan standar masukan PkM di Program Studi',
    aspek: 'Penugasan DTPR dalam PkM, roadmap PkM, kesesuaian dengan kebutuhan mitra, dan ketersediaan dana',
    sumberData: 'Roadmap PkM, Proposal & Laporan PkM, IKU.3.3',
    sasaran: 'Masukan',
    targetTerakreditasi: 'PkM berjalan dengan panduan & penugasan',
    targetUnggul: 'Terencana berbasis kebutuhan mitra, didanai memadai, & selaras roadmap',
    status: 'melampaui target unggul',
    realisasi: 'IKU.3.3 dosen melaksanakan PkM tepat sasaran mencapai 86,67% (target 80%).',
    catatan: 'Pertahankan kesesuaian sasaran PkM dengan kepakaran DTPR dan kebutuhan mitra.',
  },
  {
    id: 'IAPTS-20-B',
    klaster: 'Relevansi PkM',
    indikatorNo: 20,
    indikatorJudul: 'Penugasan dan standar masukan PkM di Program Studi',
    aspek: 'Kepatuhan etika, keselamatan/kenyamanan mitra, dan monev pelaksanaan PkM',
    sumberData: 'Laporan Monev PkM, Umpan Balik Mitra',
    sasaran: 'Proses',
    targetTerakreditasi: 'Pelaksanaan & monev PkM berjalan',
    targetUnggul: 'Monev sistematis, etika terjaga, & tindak lanjut perbaikan mitra jelas',
    status: 'mencapai target terakreditasi',
    realisasi: 'Kegiatan PkM dimonitor oleh LPPM dan mendapat sambutan baik dari masyarakat.',
    catatan: 'Dokumentasikan hasil monev lapangan dan tindak lanjut perbaikan program secara berkala.',
  },
  {
    id: 'IAPTS-21-A',
    klaster: 'Relevansi PkM',
    indikatorNo: 21,
    indikatorJudul: 'Pelaksanaan PkM DTPR bersama mahasiswa dan integrasi ke kurikulum/pembelajaran',
    aspek: 'Keterlibatan mahasiswa dalam PkM DTPR dan integrasi hasil PkM ke perkuliahan/tugas akhir',
    sumberData: 'Laporan PkM, RPS, IKU.3.1',
    sasaran: 'Proses',
    targetTerakreditasi: 'Mahasiswa dilibatkan dalam PkM',
    targetUnggul: 'Pelibatan mahasiswa tinggi & hasil PkM memperkaya pembelajaran/kurikulum',
    status: 'melampaui target unggul',
    realisasi: 'IKU.3.1 program Desa Binaan / Pusat Dakwah Terpadu aktif mencapai 3 program (target 1).',
    catatan: 'Tingkatkan integrasi pengalaman/luaran PkM ke dalam bahan ajar dan kegiatan mahasiswa.',
  },
  {
    id: 'IAPTS-21-B',
    klaster: 'Relevansi PkM',
    indikatorNo: 21,
    indikatorJudul: 'Pelaksanaan PkM DTPR bersama mahasiswa dan integrasi ke kurikulum/pembelajaran',
    aspek: 'Keberlanjutan program pendampingan mitra/komunitas binaan',
    sumberData: 'Dokumen Kemitraan/MoA/IA, Laporan Lanjutan PkM',
    sasaran: 'Proses',
    targetTerakreditasi: 'Terdapat kegiatan lanjutan/pendampingan',
    targetUnggul: 'Pendampingan berkelanjutan dengan kemandirian mitra terukur',
    status: 'mencapai target unggul',
    realisasi: 'Pendampingan dakwah, pengajaran, dan pembinaan keagamaan berjalan berkelanjutan.',
    catatan: 'Lengkapi dokumen perjanjian/implementasi kerja sama (MoA/IA) pada setiap lokasi binaan.',
  },
  {
    id: 'IAPTS-22-A',
    klaster: 'Relevansi PkM',
    indikatorNo: 22,
    indikatorJudul: 'Ketercapaian luaran dan rekognisi PkM Program Studi',
    aspek: 'Ketercapaian luaran peningkatan kapasitas/kemandirian mitra dan publikasi/dokumentasi PkM',
    sumberData: 'Laporan Luaran PkM, Publikasi PkM',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Luaran PkM tercapai sesuai rencana',
    targetUnggul: 'Luaran berdampak tinggi, terdokumentasi baik, & terpublikasi/terdiseminasi',
    status: 'mencapai target terakreditasi',
    realisasi: 'Luaran kegiatan PkM tercapai sesuai rencana dan dilaporkan kepada LPPM.',
    catatan: 'Tingkatkan publikasi luaran PkM pada jurnal pengabdian atau media diseminasi terbuka.',
  },
  {
    id: 'IAPTS-22-B',
    klaster: 'Relevansi PkM',
    indikatorNo: 22,
    indikatorJudul: 'Ketercapaian luaran dan rekognisi PkM Program Studi',
    aspek: 'Rekognisi/apresiasi mitra dan masyarakat atas pelaksanaan PkM',
    sumberData: 'Survei Kepuasan Masyarakat PkM, IKU.3.2',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Apresiasi/kepuasan mitra terukur',
    targetUnggul: 'Tingkat kepuasan sangat tinggi (93,75%) & rekognisi kuat',
    status: 'melampaui target unggul',
    realisasi: 'IKU.3.2 tingkat kepuasan masyarakat terhadap PkM mencapai 93,75% (target 75%).',
    catatan: 'Pertahankan kualitas hubungan baik dengan masyarakat dan lembaga mitra.',
  },
  {
    id: 'IAPTS-23-A',
    klaster: 'Relevansi PkM',
    indikatorNo: 23,
    indikatorJudul: 'Pengakuan kepakaran dan HKI/karya terapan dari kegiatan PkM',
    aspek: 'Pengakuan kepakaran dosen/tim dalam penyelesaian masalah masyarakat/mitra',
    sumberData: 'Bukti Kepakaran / Undangan Narasumber / Rekomendasi',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Terdapat pengakuan/peran kepakaran',
    targetUnggul: 'Pengakuan kepakaran luas & berkelanjutan',
    status: 'mencapai target terakreditasi',
    realisasi: 'Dosen berperan sebagai narasumber, pembimbing, dan pengajar di bidang keahliannya.',
    catatan: 'Dokumentasikan bukti undangan/kepakaran dan luaran karya terapan/HKI yang dihasilkan.',
  },
  {
    id: 'IAPTS-23-B',
    klaster: 'Relevansi PkM',
    indikatorNo: 23,
    indikatorJudul: 'Pengakuan kepakaran dan HKI/karya terapan dari kegiatan PkM',
    aspek: 'Dampak PkM terhadap kemandirian dan kesejahteraan masyarakat/mitra',
    sumberData: 'Laporan Evaluasi Dampak PkM',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Dampak positif teramati pada mitra',
    targetUnggul: 'Dampak nyata & terukur pada peningkatan kapasitas/kemandirian mitra',
    status: 'mencapai target terakreditasi',
    realisasi: 'Masyarakat memperoleh manfaat edukasi dan pembinaan keagamaan.',
    catatan: 'Susun indikator keberhasilan dampak PkM yang terukur pada setiap program.',
  },

  // --- KLASTER 5: AKUNTABILITAS (Butir 24-35) ---
  {
    id: 'IAPTS-24-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 24,
    indikatorJudul: 'Renstra dan Organisasi Tata Kerja (OTK) yang mendukung Program Studi',
    aspek: 'Kejelasan rencana strategis/operasional dan struktur organisasi/tupoksi di tingkat Prodi',
    sumberData: 'Renstra/Renop, OTK, SK Kaprodi/Unit',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Rencana kerja & tupoksi tersedia',
    targetUnggul: 'Renstra/Renop terarah, OTK jelas, & selaras dengan visi misi Prodi',
    status: 'mencapai target terakreditasi',
    realisasi: 'Program studi menyusun rencana kerja dan menjalankan tugas sesuai struktur organisasi.',
    catatan: 'Pastikan sinkronisasi target kinerja Prodi dengan Renstra/Renop institusi.',
  },
  {
    id: 'IAPTS-25-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 25,
    indikatorJudul: 'Pelaksanaan tata pamong di tingkat Program Studi',
    aspek: 'Penerapan prinsip tata pamong yang kredibel, transparan, akuntabel, bertanggung jawab, dan adil di Prodi',
    sumberData: 'Notulensi Rapat Prodi, Kebijakan & Layanan Prodi',
    sasaran: 'Proses',
    targetTerakreditasi: 'Tata pamong berjalan sesuai aturan',
    targetUnggul: 'Tata pamong partisipatif, akuntabel, & terdokumentasi tertib',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pengelolaan akademik Prodi dilakukan melalui rapat rutin dan koordinasi dosen.',
    catatan: 'Tertibkan dokumentasi notulensi rapat Prodi dan tindak lanjut keputusannya.',
  },
  {
    id: 'IAPTS-26-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 26,
    indikatorJudul: 'Pengelolaan sistem data dan TIK di tingkat Program Studi',
    aspek: 'Ketertiban pengelolaan data mahasiswa, nilai, kelulusan, dan pemanfaatan TIK di Prodi',
    sumberData: 'SIAKAD, DB Mahasiswa/Kelulusan, PD-Dikti',
    sasaran: 'Proses',
    targetTerakreditasi: 'Data Prodi dikelola & dilaporkan',
    targetUnggul: 'Data mutakhir, akurat, aman, & terintegrasi dengan sistem institusi',
    status: 'Tidak mencapai target',
    realisasi: 'Ditemukan anomali tanggal masuk, #VALUE!, NIM ganda, status kelulusan belum sync, & nilai 17 lulusan TA 2026 belum lengkap.',
    catatan: 'Segera bersihkan anomali data Prodi dan pastikan kesesuaian data sebelum sinkronisasi PD-Dikti.',
  },
  {
    id: 'IAPTS-27-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 27,
    indikatorJudul: 'Komitmen pimpinan terhadap penjaminan mutu dan kinerja Program Studi',
    aspek: 'Dukungan kebijakan, anggaran, dan pembinaan pimpinan terhadap mutu dan target kinerja Prodi',
    sumberData: 'Keputusan Pimpinan, RTM, RKAT',
    sasaran: 'Proses',
    targetTerakreditasi: 'Pimpinan mendukung pelaksanaan mutu',
    targetUnggul: 'Komitmen pimpinan kuat, responsif terhadap temuan AMI/RTM, & berorientasi capaian',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pimpinan institusi dan LPM menindaklanjuti evaluasi kinerja melalui forum RTM.',
    catatan: 'Pastikan dukungan tindak lanjut terhadap kendala kelulusan tepat waktu, sarana praktik, dan IKU.',
  },
  {
    id: 'IAPTS-28-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 28,
    indikatorJudul: 'Praktik Good University Governance (GUG), etika akademik, dan kampus aman',
    aspek: 'Penegakan etika akademik, anti-plagiarisme, anti-perundungan/kekerasan, dan keselamatan kampus',
    sumberData: 'Pedoman Etika, Mekanisme Pengaduan, Sosialisasi',
    sasaran: 'Proses',
    targetTerakreditasi: 'Aturan etika & keamanan tersedia',
    targetUnggul: 'Budaya integritas & kampus aman berjalan konsisten dengan mekanisme pencegahan/penanganan jelas',
    status: 'mencapai target terakreditasi',
    realisasi: 'Pembinaan akhlak dan tata tertib diterapkan di lingkungan kampus dan asrama.',
    catatan: 'Dokumentasikan sosialisasi etika akademik, anti-perundungan, dan saluran pelaporan secara berkala.',
  },
  {
    id: 'IAPTS-29-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 29,
    indikatorJudul: 'Manajemen POAC (Planning, Organizing, Actuating, Controlling) di Program Studi',
    aspek: 'Penerapan fungsi perencanaan, pengorganisasian, pelaksanaan, dan pengendalian program kerja Prodi',
    sumberData: 'Program Kerja Prodi, Laporan Kegiatan, Evaluasi/Monev',
    sasaran: 'Proses',
    targetTerakreditasi: 'Perencanaan & pelaksanaan program berjalan',
    targetUnggul: 'Siklus POAC berjalan lengkap & terukur dengan evaluasi/pengendalian rutin',
    status: 'mencapai target terakreditasi',
    realisasi: 'Prodi menyusun rencana semesteran dan melakukan evaluasi akademik.',
    catatan: 'Perkuat pengendalian (controlling) pada penyelesaian tugas akhir dan ketercapaian target Prodi.',
  },
  {
    id: 'IAPTS-30-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 30,
    indikatorJudul: 'Suasana akademik yang kondusif di Program Studi',
    aspek: 'Ketersediaan dan keterlaksanaan kegiatan ilmiah, diskusi, seminar, dan pembinaan akademik mahasiswa',
    sumberData: 'Agenda Kegiatan Ilmiah, Dokumentasi Seminar/Diskusi',
    sasaran: 'Proses',
    targetTerakreditasi: 'Kegiatan ilmiah/akademik dilaksanakan',
    targetUnggul: 'Suasana akademik aktif, produktif, & melibatkan dosen serta mahasiswa secara luas',
    status: 'mencapai target terakreditasi',
    realisasi: 'Kegiatan pembinaan akademik, kajian keislaman, dan bimbingan mahasiswa berjalan.',
    catatan: 'Tingkatkan frekuensi diskusi ilmiah/bedah karya mahasiswa dan dokumentasi kegiatannya.',
  },
  {
    id: 'IAPTS-31-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 31,
    indikatorJudul: 'Penerimaan Mahasiswa Baru (PMB) dan perluasan akses pendidikan',
    aspek: 'Pelaksanaan seleksi PMB yang transparan serta upaya perluasan akses/dukungan bagi calon mahasiswa',
    sumberData: 'Pedoman PMB, Data Pendaftar & Registrasi Ulang',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Proses PMB berjalan sesuai ketentuan',
    targetUnggul: 'Seleksi objektif, akses inklusif/terjangkau, & rekrutmen terarah',
    status: 'mencapai target terakreditasi',
    realisasi: 'PMB dilaksanakan setiap tahun akademik dengan pemetaan awal kemampuan mahasiswa.',
    catatan: 'Jaga konsistensi data angkatan dan tahun masuk mahasiswa baru pada sistem akademik.',
  },
  {
    id: 'IAPTS-32-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 32,
    indikatorJudul: 'PKKMB dan layanan kemahasiswaan di Program Studi',
    aspek: 'Pelaksanaan orientasi mahasiswa baru (PKKMB) dan layanan bimbingan/konseling/kemahasiswaan',
    sumberData: 'Laporan PKKMB, Layanan Bimbingan/Kemahasiswaan',
    sasaran: 'Proses',
    targetTerakreditasi: 'PKKMB & layanan kemahasiswaan berjalan',
    targetUnggul: 'PKKMB edukatif/bebas kekerasan & layanan kemahasiswaan responsif serta terukur',
    status: 'mencapai target terakreditasi',
    realisasi: 'Orientasi dan pembinaan awal mahasiswa baru berjalan terintegrasi dengan kehidupan kampus/asrama.',
    catatan: 'Dokumentasikan laporan PKKMB, bimbingan akademik/konseling, dan tindak lanjut kebutuhannya.',
  },
  {
    id: 'IAPTS-33-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 33,
    indikatorJudul: 'Layanan administrasi akademik yang bersih, tertib, dan profesional',
    aspek: 'Ketepatan layanan KRS, KHS, transkrip, surat-menyurat, dan proses kelulusan/yudisium di Prodi',
    sumberData: 'SOP Layanan Akademik, SIAKAD, Dokumen Kelulusan',
    sasaran: 'Proses',
    targetTerakreditasi: 'Layanan akademik berjalan',
    targetUnggul: 'Cepat, akurat, bebas pungli/penyimpangan, & terdokumentasi baik',
    status: 'mencapai target terakreditasi',
    realisasi: 'Layanan administrasi akademik dan yudisium dilaksanakan; penggunaan SIAKAD (IKU.1.2) 62,5% dari target 80%.',
    catatan: 'Percepat digitalisasi layanan di SIAKAD dan pastikan kelengkapan dokumen yudisium/ijazah.',
  },
  {
    id: 'IAPTS-34-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 34,
    indikatorJudul: 'Survei kepuasan mahasiswa dan dosen terhadap tata pamong & pengelolaan Prodi',
    aspek: 'Pelaksanaan survei kepuasan dan tindak lanjut perbaikannya di tingkat Prodi',
    sumberData: 'Instrumen & Hasil Survei Kepuasan, RTL Survei',
    sasaran: 'Proses',
    targetTerakreditasi: 'Survei kepuasan dilaksanakan',
    targetUnggul: 'Survei rutin dengan tingkat kepuasan tinggi & RTL terukur',
    status: 'mencapai target terakreditasi',
    realisasi: 'Evaluasi/survei dilakukan sebagai bagian dari penjaminan mutu.',
    catatan: 'Rekap hasil survei kepuasan per semester secara baku dan tindak lanjuti pada RTM.',
  },
  {
    id: 'IAPTS-35-A',
    klaster: 'Akuntabilitas',
    indikatorNo: 35,
    indikatorJudul: 'Zona layanan berintegritas dan akuntabilitas kinerja Program Studi',
    aspek: 'Ketercapaian target kinerja Prodi dan komitmen integritas layanan bebas penyimpangan',
    sumberData: 'Laporan Kinerja Prodi, Evaluasi Capaian',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Target dasar kinerja Prodi tercapai',
    targetUnggul: 'Capaian kinerja tinggi, transparan, & berintegritas kuat',
    status: 'mencapai target terakreditasi',
    realisasi: 'Prodi melaporkan capaian akademik dan mengikuti evaluasi mutu institusi.',
    catatan: 'Tingkatkan pencapaian indikator keluaran (kelulusan tepat waktu, PKS, luaran publikasi/ISBN).',
  },

  // --- KLASTER 6: DIFERENSIASI MISI (Butir 36-39) ---
  {
    id: 'IAPTS-36-A',
    klaster: 'Diferensiasi Misi',
    indikatorNo: 36,
    indikatorJudul: 'Visi keilmuan dan renstra pengembangan Program Studi',
    aspek: 'Kejelasan visi keilmuan Prodi dan kesesuaiannya dengan diferensiasi misi institusi',
    sumberData: 'Visi Keilmuan Prodi, Renstra/Renop',
    sasaran: 'Masukan',
    targetTerakreditasi: 'Visi keilmuan Prodi tersedia',
    targetUnggul: 'Visi keilmuan tajam, khas, & menjadi rujukan pengembangan kurikulum, riset, serta PkM Prodi',
    status: 'mencapai target unggul',
    realisasi: "Prodi memiliki visi keilmuan yang selaras dengan kekhasan STAI Imam Syafi'i.",
    catatan: 'Pastikan visi keilmuan Prodi dipahami dan tercermin dalam seluruh RPS dan kegiatan ilmiah.',
  },
  {
    id: 'IAPTS-37-A',
    klaster: 'Diferensiasi Misi',
    indikatorNo: 37,
    indikatorJudul: 'Pelaksanaan pendidikan sesuai fokus diferensiasi misi Program Studi',
    aspek: 'Penerapan fokus keilmuan/kekhasan misi dalam mata kuliah, pembelajaran, dan pembinaan mahasiswa Prodi',
    sumberData: 'RPS, Bahan Ajar, Evaluasi Tahfidz/Bahasa/Kitab Turats',
    sasaran: 'Proses',
    targetTerakreditasi: 'Fokus misi tampak pada mata kuliah/kegiatan',
    targetUnggul: 'Terintegrasi kuat dalam proses pembelajaran & pembinaan kompetensi lulusan Prodi',
    status: 'mencapai target unggul',
    realisasi: 'Pembelajaran dan pembinaan mahasiswa menguatkan kompetensi bahasa Arab, kajian turats, tahfidz, dan akhlak.',
    catatan: 'Kuatkan integrasi kekhasan pada tugas akhir/skripsi dan portofolio lulusan Prodi.',
  },
  {
    id: 'IAPTS-38-A',
    klaster: 'Diferensiasi Misi',
    indikatorNo: 38,
    indikatorJudul: 'Evaluasi ketercapaian tujuan dan luaran khas Program Studi',
    aspek: 'Evaluasi berkala ketercapaian tujuan Prodi dan luaran khas lulusan',
    sumberData: 'Evaluasi Capaian Prodi, Rekap Muqabalah/Munaqasyah/Kompetensi',
    sasaran: 'Luaran/Capaian',
    targetTerakreditasi: 'Tujuan & luaran khas dievaluasi',
    targetUnggul: 'Evaluasi sistematis dengan capaian luaran khas tinggi & berkelanjutan',
    status: 'mencapai target unggul',
    realisasi: 'Capaian kelulusan Muqabalah & Munaqasyah (100% TA 2021–2025) dan standar kekhasan terpantau.',
    catatan: 'Selesaikan input nilai 17 lulusan TA 2026 dan evaluasi tren tiap angkatan secara konsisten.',
  },
  {
    id: 'IAPTS-39-A',
    klaster: 'Diferensiasi Misi',
    indikatorNo: 39,
    indikatorJudul: 'Pengakuan dan apresiasi masyarakat terhadap Program Studi dalam 5 tahun terakhir',
    aspek: 'Pengakuan, penghargaan, atau apresiasi pemangku kepentingan/masyarakat atas kinerja & kekhasan Prodi',
    sumberData: 'Bukti Apresiasi/Rekognisi, Tracer Study, Kerja Sama',
    sasaran: 'Dampak',
    targetTerakreditasi: 'Terdapat apresiasi/pengakuan dari mitra/masyarakat',
    targetUnggul: 'Apresiasi luas & berkelanjutan selama 5 tahun terakhir yang memperkuat reputasi Prodi',
    status: 'mencapai target terakreditasi',
    realisasi: 'Lulusan dan kegiatan Prodi mendapat apresiasi dari masyarakat, pesantren, dan lembaga mitra.',
    catatan: 'Arsipkan bukti pengakuan/apresiasi eksternal dalam 5 tahun terakhir secara terpusat dan terindeks.',
  },
];

const LAMDIK_PBA_SEED_ITEMS: RawLamdikSeed[] = [
  // KRITERIA 1: VMTS
  {
    id: 'K1.1',
    kriteria: 'K1',
    aspek: 'Kesesuaian Visi Keilmuan (Scientific Vision) & Tujuan Program Studi S1 PBA dengan VMTS UPPS/STAIIS serta kejelasan arah pengembangan pendidikan bahasa Arab.',
    rujukan: 'Dokumen Renstra UPPS & Prodi PBA, SK Penetapan Visi Keilmuan PBA, Berita Acara Lokakarya VMTS.',
    targetMin: 'Visi keilmuan PS selaras dengan VMTS UPPS dan melibatkan pemangku kepentingan internal.',
    targetUnggul: 'Visi keilmuan PS sangat spesifik (inovasi pembelajaran bahasa Arab berbasis turats & teknologi), melibatkan pemangku kepentingan internal & eksternal.',
    realisasi: 'Visi Keilmuan Prodi PBA telah ditetapkan melalui lokakarya yang melibatkan pakar IMLA, alumni, dan pimpinan pesantren/madrasah.',
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Pertahankan konsistensi implementasi visi keilmuan dalam setiap revisi RPS semester gasal/genap.',
    pic: 'Kaprodi S1 PBA',
    targetWaktu: '2026-12-30',
    statusRtl: 'Selesai / Berjalan',
  },
  {
    id: 'K1.2',
    kriteria: 'K1',
    aspek: 'Mekanisme sosialisasi, pemahaman sivitas akademika (dosen, tendik, mahasiswa PBA), dan evaluasi ketercapaian strategi pencapaian VMTS.',
    rujukan: 'Laporan Survei Pemahaman VMTS Prodi PBA (TS-2 s.d. TS), Media Sosialisasi (Website/Banner/Pedoman Akademik).',
    targetMin: 'Tersedia bukti sosialisasi VMTS dan survei pemahaman dengan tingkat pemahaman >= 75%.',
    targetUnggul: 'Tingkat pemahaman sivitas >= 90%, didukung laporan evaluasi capaian Renstra tahunan dan tindak lanjutnya.',
    realisasi: 'Survei pemahaman VMTS menunjukkan skor 88,5% pada mahasiswa dan dosen PBA; sosialisasi rutin saat PBAK.',
    link: '',
    status: 'mencapai target terakreditasi',
    rtl: 'Tingkatkan sosialisasi berbasis infografis dwibahasa (Arab-Indonesia) di ruang kuliah & portal mahasiswa untuk mencapai >= 90%.',
    pic: 'Kaprodi PBA & GKM',
    targetWaktu: '2027-01-30',
    statusRtl: 'Dalam Proses',
  },
  // KRITERIA 2: TATA PAMONG, TATA KELOLA & KERJASAMA
  {
    id: 'K2.1',
    kriteria: 'K2',
    aspek: 'Perwujudan Good Governance (kredibel, transparan, akuntabel, bertanggung jawab, adil) serta efektivitas kepemimpinan operasional, organisasional, dan publik Kaprodi PBA.',
    rujukan: 'Statuta STAIIS, OTK, SK Pengangkatan Kaprodi PBA, Laporan Kinerja Tahunan Prodi PBA.',
    targetMin: 'Sistem tata pamong berjalan sesuai OTK dan didukung dokumen formal lengkap.',
    targetUnggul: 'Tata pamong sangat efektif, memiliki bukti kepemimpinan publik Kaprodi PBA di tingkat nasional/internasional (misal pengurus IMLA/asosiasi).',
    realisasi: 'Struktur organisasi dan tupoksi Kaprodi serta Sekretaris Prodi PBA terdokumentasi lengkap dalam OTK dan SOP.',
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Dorong keterlibatan aktif Kaprodi dalam forum asosiasi Prodi PBA nasional (PPBA/IMLA).',
    pic: 'Kaprodi S1 PBA',
    targetWaktu: '2027-02-15',
    statusRtl: 'Selesai / Berjalan',
  },
  {
    id: 'K2.2',
    kriteria: 'K2',
    aspek: 'Implementasi Sistem Penjaminan Mutu Internal (SPMI) siklus PPEPP di tingkat Prodi PBA serta pengendalian risiko/problematika (السيطرة على الاشكاليات).',
    rujukan: 'Dokumen SPMI (Kebijakan, Manual, Standar, Formulir), Laporan AMI PBA, Notulensi RTM, Risk Register Prodi.',
    targetMin: 'Terlaksananya siklus PPEPP (minimal P-P-E) secara berkala setiap tahun.',
    targetUnggul: 'Terlaksananya siklus PPEPP lengkap (hingga Pengendalian & Peningkatan) dengan rekam jejak RTM dan penurunan temuan berulang.',
    realisasi: 'AMI dilaksanakan rutin oleh LPM dan ditindaklanjuti dalam RTM institusi dengan matriks pengendalian problematika.',
    link: '',
    status: 'melampaui target unggul',
    rtl: 'Jadikan format lembar audit PBA berbasis risiko sebagai model baku bagi seluruh unit di STAIIS.',
    pic: 'LPM & GKM PBA',
    targetWaktu: '2026-12-15',
    statusRtl: 'Selesai / Berjalan',
  },
  {
    id: 'K2.3',
    kriteria: 'K2',
    aspek: 'Kerjasama tridharma (pendidikan, penelitian, PkM) tingkat internasional, nasional, dan wilayah/lokal yang relevan dengan bidang Pendidikan Bahasa Arab.',
    rujukan: 'Tabel DKPS 1 (Kerjasama Tridharma), Dokumen MoU, MoA, IA (Implementation Arrangement), dan Laporan Hasil Kerjasama.',
    targetMin: 'Memiliki kerjasama aktif tingkat lokal/nasional dengan bukti IA yang relevan dengan PS PBA.',
    targetUnggul: 'Memiliki kerjasama aktif tingkat internasional (Timur Tengah/ASEAN), nasional, dan mitra madrasah/pesantren dengan dampak terukur.',
    realisasi: 'Kerjasama nasional dan lokal (madrasah/pesantren mitra PPL) berjalan baik, namun MoA/IA aktif tingkat internasional khusus PBA baru 1 dokumen.',
    link: '',
    status: 'Tidak mencapai target',
    rtl: 'Akar masalah: Belum optimalnya realisasi IA pasca-MoU dengan kampus luar negeri. RTL: Eksekusi IA visiting lecture & joint seminar dengan mitra kampus Timur Tengah/ASEAN.',
    pic: 'Kaprodi PBA & Bagian Kerjasama',
    targetWaktu: '2027-03-01',
    statusRtl: 'Belum Mulai',
  },
  // KRITERIA 3: MAHASISWA
  {
    id: 'K3.1',
    kriteria: 'K3',
    aspek: 'Sistem rekrutmen dan seleksi calon mahasiswa baru Prodi S1 PBA (kualitas input, keketatan pendaftar vs diterima, dan pemerataan asal daerah).',
    rujukan: 'Tabel DKPS 2 (Seleksi Mahasiswa Baru), Pedoman PMB STAIIS, Laporan Hasil Ujian Masuk (Tes Potensi & Kemampuan Dasar Bahasa Arab).',
    targetMin: 'Sistem seleksi terdokumentasi dan konsisten dilaksanakan dengan rasio pendaftar >= 1:1,5.',
    targetUnggul: 'Rasio keketatan pendaftar tinggi (>= 1:3), instrumen tes terstandar (tes bahasa Arab & wawancara), serta asal daerah beragam.',
    realisasi: 'Rasio pendaftar terhadap mahasiswa baru PBA tahun TS sebesar 1:2,1 melalui jalur reguler dan beasiswa tahfidz/pesantren.',
    link: '',
    status: 'mencapai target terakreditasi',
    rtl: 'Perluas promosi PMB PBA ke MA/Pesantren unggulan se-Jawa Barat & Jabodetabek untuk meningkatkan rasio keketatan.',
    pic: 'Panitia PMB & Kaprodi PBA',
    targetWaktu: '2027-02-28',
    statusRtl: 'Dalam Proses',
  },
  {
    id: 'K3.2',
    kriteria: 'K3',
    aspek: "Layanan kemahasiswaan (penalaran/minat bakat, kesejahteraan/beasiswa, bimbingan karier, dan pembinaan lingkungan berbahasa Arab / Bi'ah Lughawiyah).",
    rujukan: "SK Program Bi'ah Lughawiyah, Laporan Kegiatan HMPS PBA, Data Penerima Beasiswa, Bukti Layanan Konseling & Karier.",
    targetMin: 'Tersedia layanan kemahasiswaan dasar dan terlaksana secara rutin.',
    targetUnggul: "Layanan kemahasiswaan sangat komprehensif, didukung program unggulan Bi'ah Lughawiyah / Klub Debat & Kaligrafi Arab yang aktif.",
    realisasi: "Program Bi'ah Lughawiyah harian dan klub debat bahasa Arab aktif berjalan di bawah bimbingan dosen PBA.",
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Dokumentasikan seluruh sertifikat dan laporan kegiatan HMPS PBA dalam repositori digital terpadu.',
    pic: 'Waket III & Pembina HMPS PBA',
    targetWaktu: '2027-01-15',
    statusRtl: 'Selesai / Berjalan',
  },
  // KRITERIA 4: SUMBER DAYA MANUSIA
  {
    id: 'K4.1',
    kriteria: 'K4',
    aspek: 'Kecukupan jumlah Dosen Tetap Program Studi (DTPS) yang memiliki bidang keahlian sesuai kompetensi inti Prodi S1 Pendidikan Bahasa Arab (minimal 5 DTPS).',
    rujukan: 'Tabel DKPS 3 (Profil DTPS), SK Pengangkatan Dosen Tetap, Ijazah S2/S3 (PBA / Bahasa & Sastra Arab), Data PD-Dikti.',
    targetMin: 'Jumlah DTPS >= 5 orang dengan kualifikasi minimal S2 linier Pendidikan Bahasa Arab / Bahasa Arab.',
    targetUnggul: 'Jumlah DTPS >= 6 orang dengan >= 30% berkualifikasi Doktor (S3) linier Pendidikan Bahasa Arab / Linguistik Arab.',
    realisasi: 'Terdapat 6 DTPS homebase PBA berkualifikasi S2 linier, namun persentase dosen berkualifikasi Doktor (S3) masih 16,7% (1 orang, 2 sedang studi lanjut).',
    link: '',
    status: 'mencapai target terakreditasi',
    rtl: 'Monitor percepatan penyelesaian studi S3 bagi 2 DTPS PBA yang sedang menempuh program doktoral.',
    pic: 'Waket II & Kaprodi PBA',
    targetWaktu: '2027-06-30',
    statusRtl: 'Dalam Proses',
  },
  {
    id: 'K4.2',
    kriteria: 'K4',
    aspek: 'Jabatan Fungsional Akademik (JFA) dan Sertifikasi Pendidik (Serdos) DTPS Prodi PBA.',
    rujukan: 'Tabel DKPS 3, SK JFA (Asisten Ahli, Lektor, Lektor Kepala, Guru Besar), Sertifikat Pendidik Profesional.',
    targetMin: 'Minimal 50% DTPS memiliki JFA (minimal Asisten Ahli) dan >= 20% bersertifikat pendidik.',
    targetUnggul: 'Minimal 70% DTPS memiliki JFA Lektor / Lektor Kepala / GB dan >= 60% memiliki Sertifikat Pendidik.',
    realisasi: '66,7% DTPS sudah memiliki JFA (Lektor & Asisten Ahli), namun persentase Serdos DTPS PBA baru mencapai 33,3%.',
    link: '',
    status: 'Tidak mencapai target',
    rtl: 'Akar masalah: Beberapa DTPS baru memenuhi masa kerja pengajuan Serdos. RTL: Pendampingan pengisian BKD/SISTER dan portofolio Serdos gelombang berikutnya.',
    pic: 'Kepegawaian & LPM',
    targetWaktu: '2027-03-30',
    statusRtl: 'Dalam Proses',
  },
  {
    id: 'K4.3',
    kriteria: 'K4',
    aspek: 'Rasio jumlah mahasiswa aktif Prodi PBA terhadap jumlah DTPS serta Ekuivalensi Waktu Mengajar Penuh (EWMP) DTPS (12–16 SKS).',
    rujukan: 'Tabel DKPS 4 (EWMP DTPS) & Tabel DKPS 5 (Rasio Dosen:Mahasiswa), Laporan BKD Semester Gasal/Genap.',
    targetMin: 'Rasio DTPS:Mahasiswa <= 1:45 (rumpun agama/sosial) dan rata-rata EWMP 12–16 SKS.',
    targetUnggul: 'Rasio DTPS:Mahasiswa ideal (1:15 s.d. 1:25) dan 100% DTPS memiliki EWMP proporsional 12–16 SKS.',
    realisasi: 'Rasio DTPS:Mahasiswa PBA saat ini 1:22 dengan rata-rata beban EWMP 14,2 SKS per semester.',
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Pertahankan distribusi SKS mengajar, penelitian, dan PkM secara merata pada setiap awal semester.',
    pic: 'Kaprodi PBA',
    targetWaktu: '2027-02-01',
    statusRtl: 'Selesai / Berjalan',
  },
  {
    id: 'K4.4',
    kriteria: 'K4',
    aspek: 'Kualifikasi dan kompetensi Tenaga Kependidikan (Laboran Bahasa/Multimedia, Pustakawan, dan Staf Administrasi Akademik Prodi PBA).',
    rujukan: 'Tabel DKPS 7 (Tenaga Kependidikan), Ijazah Tendik, Sertifikat Pelatihan/Kompetensi Laboran & Pustakawan.',
    targetMin: 'Tersedia tenaga administrasi, pustakawan, dan pengelola lab dengan kualifikasi minimal D3/S1.',
    targetUnggul: 'Seluruh tendik memiliki sertifikat kompetensi sesuai bidang tugasnya (pengelolaan lab bahasa & otomasi perpustakaan).',
    realisasi: 'Staf admin dan pustakawan berkualifikasi S1, namun pengelola laboratorium bahasa belum memiliki sertifikat pelatihan laboran khusus.',
    link: '',
    status: 'mencapai target terakreditasi',
    rtl: 'Ikutsertakan pengelola laboratorium bahasa dalam pelatihan pengelolaan lab multimedia/bahasa.',
    pic: 'Waket II & Kepala Lab',
    targetWaktu: '2027-04-15',
    statusRtl: 'Belum Mulai',
  },
  // KRITERIA 5: KEUANGAN, SARANA, DAN PRASARANA
  {
    id: 'K5.1',
    kriteria: 'K5',
    aspek: 'Kecukupan, realisasi, dan proporsi dana operasional pendidikan, penelitian, dan PkM per mahasiswa/DTPS di Prodi PBA.',
    rujukan: 'Tabel DKPS 8 (Penggunaan Dana), RKAT STAIIS & Prodi PBA, Laporan Realisasi Anggaran.',
    targetMin: 'Dana operasional pendidikan >= Rp 10 juta/mhs/tahun; dana penelitian >= Rp 5 juta/DTPS/tahun; PkM >= Rp 2,5 juta/DTPS/tahun.',
    targetUnggul: 'Dana operasional >= Rp 20 juta/mhs/tahun; dana penelitian >= Rp 10 juta/DTPS/tahun; PkM >= Rp 5 juta/DTPS/tahun.',
    realisasi: 'Alokasi dana operasional pendidikan dan hibah internal penelitian/PkM dosen PBA terpenuhi sesuai standar minimal RKAT.',
    link: '',
    status: 'mencapai target terakreditasi',
    rtl: 'Dorong DTPS PBA mengajukan hibah penelitian kompetitif eksternal (Litapdimas Kemenag) untuk meningkatkan rasio dana riset.',
    pic: 'LPPM & Kaprodi PBA',
    targetWaktu: '2027-03-15',
    statusRtl: 'Dalam Proses',
  },
  {
    id: 'K5.2',
    kriteria: 'K5',
    aspek: 'Ketersediaan, aksesibilitas, dan kemutakhiran sarana prasarana pembelajaran Bahasa Arab (Laboratorium Bahasa/Audio-Visual, Ruang Microteaching, Perpustakaan/Maktabah Syamilah).',
    rujukan: 'Tabel DKPS 9 (Sarana Prasarana), Daftar Inventaris Lab Bahasa & Microteaching, Koleksi Kitab Turats & Jurnal PBA.',
    targetMin: 'Tersedia ruang kuliah representatif, lab bahasa/multimedia, ruang microteaching, dan koleksi referensi bahasa Arab memadai.',
    targetUnggul: 'Lab bahasa digital interaktif, ruang microteaching dilengkapi perekam audio-video untuk evaluasi keterampilan mengajar, serta akses e-journal Arab.',
    realisasi: 'Ruang kuliah, ruang microteaching, dan perpustakaan kitab turats/Maktabah Syamilah tersedia dengan baik; perangkat headset lab bahasa perlu peremajaan 5 unit.',
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Lakukan pemeliharaan berkala dan peremajaan 5 unit headset di Laboratorium Bahasa sebelum semester genap.',
    pic: 'Bagian Sarpras & Kepala Lab',
    targetWaktu: '2027-01-20',
    statusRtl: 'Dalam Proses',
  },
  // KRITERIA 6: PENDIDIKAN
  {
    id: 'K6.1',
    kriteria: 'K6',
    aspek: 'Keterlibatan pemangku kepentingan dalam penyusunan/peninjauan Kurikulum OBE Prodi PBA serta kesesuaian CPL dengan profil lulusan (Pendidik Bahasa Arab, Pengembang Bahan Ajar, Edulinguist).',
    rujukan: 'Dokumen Kurikulum OBE Prodi PBA, Berita Acara Peninjauan Kurikulum, Matriks Pemetaan CPL–Bahan Kajian–Mata Kuliah.',
    targetMin: 'Kurikulum mengacu KKNI/SN-Dikti berbasis OBE dan ditinjau minimal setiap 4–5 tahun.',
    targetUnggul: "Kurikulum OBE memuat kekhasan penguatan keterampilan berbahasa (Istima', Kalam, Qira'ah, Kitabah), turats, dan teknologi pembelajaran bahasa Arab, serta dievaluasi berkala.",
    realisasi: 'Dokumen Kurikulum OBE Prodi PBA sudah mencakup 4 maharah lughawiyah, metodologi pembelajaran bahasa Arab mutakhir, dan media digital.',
    link: '',
    status: 'melampaui target unggul',
    rtl: 'Lakukan evaluasi ketercapaian CPL berbasis portofolio mata kuliah inti pada akhir tahun akademik.',
    pic: 'Kaprodi PBA & Tim Kurikulum',
    targetWaktu: '2027-05-30',
    statusRtl: 'Selesai / Berjalan',
  },
  {
    id: 'K6.2',
    kriteria: 'K6',
    aspek: 'Kualitas dan ketersediaan Rencana Pembelajaran Semester (RPS) seluruh mata kuliah PBA yang memuat metode pembelajaran aktif (Case Method / Team-Based Project) & rubrik penilaian.',
    rujukan: 'Dokumen RPS Seluruh Mata Kuliah PBA, Laporan Monitoring Kesesuaian RPS dengan Realisasi Perkuliahan (BAP).',
    targetMin: '100% mata kuliah memiliki RPS yang disahkan Kaprodi dan memuat deskripsi, CPMK, materi, dan penilaian.',
    targetUnggul: '100% RPS menerapkan pendekatan SCL (Case Method/Project Based Learning), dilengkapi rubrik penilaian autentik, dan ditinjau tiap semester.',
    realisasi: '100% mata kuliah telah memiliki RPS berformat OBE, namun 15% RPS mata kuliah kebahasaan belum melampirkan rubrik penilaian kinerja secara rinci.',
    link: '',
    status: 'mencapai target terakreditasi',
    rtl: 'Lengkapi seluruh RPS dengan rubrik penilaian analitik untuk keterampilan berbicara (kalam) dan menulis (kitabah).',
    pic: 'GKM PBA & Dosen Pengampu',
    targetWaktu: '2027-01-25',
    statusRtl: 'Dalam Proses',
  },
  {
    id: 'K6.3',
    kriteria: 'K6',
    aspek: 'Integrasi hasil penelitian dan PkM DTPS ke dalam mata kuliah inti Program Studi S1 PBA dalam 3 tahun terakhir.',
    rujukan: 'Tabel DKPS 11 (Integrasi Penelitian/PkM dalam Pembelajaran), RPS & Materi Ajar yang mengutip hasil riset/PkM dosen.',
    targetMin: 'Terdapat minimal 3 mata kuliah yang mengintegrasikan hasil penelitian/PkM DTPS.',
    targetUnggul: 'Terdapat >= 10 mata kuliah inti PBA yang mengintegrasikan hasil penelitian/PkM DTPS dalam bentuk bahan ajar, studi kasus, atau modul.',
    realisasi: 'Terdapat 8 mata kuliah (Metode Pembelajaran Bahasa Arab, Evaluasi Pembelajaran, Pengembangan Media, dll.) yang mengintegrasikan hasil riset/PkM DTPS PBA.',
    link: '',
    status: 'mencapai target terakreditasi',
    rtl: 'Dorong seluruh DTPS PBA memasukkan minimal 1 topik hasil penelitian/PkM ke dalam RPS semester depan agar mencapai >= 10 mata kuliah.',
    pic: 'Kaprodi PBA & LPPM',
    targetWaktu: '2027-02-10',
    statusRtl: 'Dalam Proses',
  },
  {
    id: 'K6.4',
    kriteria: 'K6',
    aspek: 'Pelaksanaan Pengenalan Lapangan Persekolahan (PLP) / Praktik Pengalaman Lapangan (PPL) mahasiswa PBA di Madrasah/Sekolah/Pesantren mitra beserta pembimbingannya.',
    rujukan: 'Buku Pedoman PPL PBA, SK Penempatan Mahasiswa & DPL, Instrumen Penilaian Microteaching & PPL, Laporan Pelaksanaan PPL.',
    targetMin: 'Tersedia pedoman PPL, pembimbingan DPL dan guru pamong terlaksana sesuai jadwal.',
    targetUnggul: 'PPL terintegrasi dengan riset tindakan kelas (PTK) pembelajaran bahasa Arab, dibimbing DPL bersertifikat, dan menghasilkan luaran artikel/media ajar.',
    realisasi: 'Buku Pedoman PPL PBA dan pelaksanaan di madrasah mitra berjalan sangat baik, menghasilkan perangkat ajar bahasa Arab tervalidasi guru pamong.',
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Publikasikan laporan terbaik hasil PTK mahasiswa PPL ke jurnal pengabdian/pendidikan bahasa Arab.',
    pic: 'Panitia PPL & Kaprodi PBA',
    targetWaktu: '2027-04-30',
    statusRtl: 'Selesai / Berjalan',
  },
  // KRITERIA 7: PENELITIAN
  {
    id: 'K7.1',
    kriteria: 'K7',
    aspek: 'Kesesuaian penelitian DTPS PBA dengan Peta Jalan (Roadmap) Penelitian serta keterlibatan mahasiswa PBA dalam penelitian dosen (TS-2 s.d. TS).',
    rujukan: 'Tabel DKPS 13 (Penelitian DTPS yang Melibatkan Mahasiswa), Renstra & Roadmap Penelitian LPPM/Prodi PBA, SK/Laporan Penelitian.',
    targetMin: 'Minimal 25% judul penelitian DTPS melibatkan mahasiswa tugas akhir/skripsi.',
    targetUnggul: 'Minimal 50% judul penelitian DTPS sesuai roadmap PBA dan melibatkan mahasiswa secara aktif (payung penelitian skripsi/artikel bersama).',
    realisasi: 'Dari 12 judul penelitian DTPS PBA dalam 3 tahun terakhir, 7 judul (58,3%) telah melibatkan mahasiswa dalam pengambilan data & penyusunan skripsi.',
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Pertahankan skema payung penelitian dosen-mahasiswa untuk mempercepat masa penyelesaian skripsi mahasiswa PBA.',
    pic: 'LPPM & Kaprodi PBA',
    targetWaktu: '2027-03-20',
    statusRtl: 'Selesai / Berjalan',
  },
  // KRITERIA 8: PENGABDIAN KEPADA MASYARAKAT (PkM)
  {
    id: 'K8.1',
    kriteria: 'K8',
    aspek: 'Relevansi kegiatan PkM DTPS PBA dengan kepakaran Pendidikan Bahasa Arab (pelatihan guru MGMP Bahasa Arab, pendampingan pembelajaran bahasa Arab pesantren) serta pelibatan mahasiswa.',
    rujukan: 'Tabel DKPS 14 (PkM DTPS yang Melibatkan Mahasiswa), Roadmap PkM, Laporan Kegiatan PkM, Surat Keterangan Mitra.',
    targetMin: 'Minimal 25% kegiatan PkM DTPS melibatkan mahasiswa dan sesuai bidang kepakaran PBA.',
    targetUnggul: 'Minimal 50% kegiatan PkM DTPS berbasis kepakaran PBA, melibatkan mahasiswa, dan menghasilkan produk/modul yang diadopsi masyarakat/madrasah.',
    realisasi: 'Pelatihan media pembelajaran bahasa Arab digital bagi guru MTs/MA di Cianjur terlaksana rutin dengan melibatkan mahasiswa HMPS PBA (55% judul melibatkan mahasiswa).',
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Lengkapi berita acara serah terima produk/modul hasil PkM yang ditandatangani kepala madrasah mitra.',
    pic: 'LPPM & Ketua Tim PkM PBA',
    targetWaktu: '2027-02-20',
    statusRtl: 'Dalam Proses',
  },
  // KRITERIA 9: LUARAN DAN CAPAIAN TRIDHARMA
  {
    id: 'K9.1',
    kriteria: 'K9',
    aspek: 'Capaian pembelajaran lulusan yang diukur dari rata-rata Indeks Prestasi Kumulatif (IPK) lulusan Prodi S1 PBA dalam 3 tahun terakhir (TS-2 s.d. TS).',
    rujukan: 'Tabel DKPS 16 (IPK Lulusan), Rekap Yudisium & Transkrip Nilai Lulusan PBA di SIAKAD/PD-Dikti.',
    targetMin: 'Rata-rata IPK lulusan >= 3,00.',
    targetUnggul: 'Rata-rata IPK lulusan >= 3,50 dengan sebaran nilai objektif berbasis rubrik OBE.',
    realisasi: 'Rata-rata IPK lulusan Prodi S1 PBA dalam 3 tahun terakhir adalah 3,56.',
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Jaga konsistensi standar evaluasi pembelajaran dan pembimbingan akademik PA.',
    pic: 'Kaprodi PBA & Bagian Akademik',
    targetWaktu: '2027-06-01',
    statusRtl: 'Selesai / Berjalan',
  },
  {
    id: 'K9.2',
    kriteria: 'K9',
    aspek: "Prestasi akademik dan non-akademik mahasiswa Prodi S1 PBA (lomba debat bahasa Arab, pidato/khitabah, kaligrafi, qira'atul kutub, karya tulis ilmiah) tingkat wilayah, nasional, dan internasional.",
    rujukan: 'Tabel DKPS 17 (Prestasi Akademik) & Tabel DKPS 18 (Prestasi Non-Akademik), Sertifikat Piagam Penghargaan, SK Delegasi.',
    targetMin: 'Terdapat bukti prestasi mahasiswa tingkat lokal/wilayah dalam 3 tahun terakhir.',
    targetUnggul: 'Terdapat prestasi mahasiswa tingkat nasional (>= 3 prestasi) dan internasional (>= 1 prestasi) pada ajang musabaqah/festival bahasa Arab.',
    realisasi: "Mahasiswa PBA meraih Juara 1 Debat Bahasa Arab tingkat Kopertais/Wilayah dan Juara 2 Musabaqah Qira'atul Kutub tingkat Nasional.",
    link: '',
    status: 'mencapai target unggul',
    rtl: 'Siapkan tim pembinaan khusus delegasi lomba bahasa Arab tingkat ASEAN/Internasional.',
    pic: 'Waket III & Pembina Bakat PBA',
    targetWaktu: '2027-04-01',
    statusRtl: 'Dalam Proses',
  },
  {
    id: 'K9.3',
    kriteria: 'K9',
    aspek: 'Efektivitas dan produktivitas pendidikan: Rata-rata masa studi lulusan dan persentase kelulusan tepat waktu (PK1.5MTK <= 4 tahun) serta keberhasilan studi (PK2MTK).',
    rujukan: 'Tabel DKPS 19 (Masa Studi & Kelulusan Tepat Waktu), Data Kohort Mahasiswa PBA di PD-Dikti.',
    targetMin: 'Persentase kelulusan tepat waktu (<= 4 tahun) >= 50% dan keberhasilan studi >= 70%.',
    targetUnggul: 'Persentase kelulusan tepat waktu (<= 4 tahun) >= 75% dan keberhasilan studi >= 85% dengan rata-rata masa studi <= 4,0 tahun.',
    realisasi: 'Rata-rata masa studi 4,1 tahun; kelulusan tepat waktu 72% (masih 3% di bawah ambang batas unggul 75%).',
    link: '',
    status: 'mencapai target terakreditasi',
    rtl: 'Percepat pengajuan judul skripsi sejak semester 6 melalui mata kuliah Metodologi Penelitian & Seminar Proposal.',
    pic: 'Kaprodi PBA & Dosen PA',
    targetWaktu: '2027-03-10',
    statusRtl: 'Dalam Proses',
  },
  {
    id: 'K9.4',
    kriteria: 'K9',
    aspek: 'Pelacakan lulusan (Tracer Study): Waktu tunggu lulusan mendapatkan pekerjaan pertama (< 6 bulan) dan kesesuaian bidang kerja lulusan PBA (guru bahasa Arab, dosen, instruktur bahasa, penerjemah).',
    rujukan: 'Tabel DKPS 20–22 (Tracer Study), Laporan Hasil Tracer Study Terpusat LPM/CDC, Bukti Kuesioner.',
    targetMin: 'Waktu tunggu <= 12 bulan dan kesesuaian bidang kerja >= 60%.',
    targetUnggul: 'Waktu tunggu <= 6 bulan (>= 75% lulusan) dan kesesuaian bidang kerja dengan profil lulusan PBA >= 80%.',
    realisasi: '84% lulusan PBA terserap kerja dalam waktu < 6 bulan sebagai guru bahasa Arab di madrasah/pesantren dengan tingkat kesesuaian bidang kerja 86%.',
    link: '',
    status: 'melampaui target unggul',
    rtl: 'Tingkatkan response rate pengisian tracer study alumni hingga >= 85% setiap kohort.',
    pic: 'Tim Tracer Study & Kaprodi PBA',
    targetWaktu: '2027-02-25',
    statusRtl: 'Selesai / Berjalan',
  },
  {
    id: 'K9.5',
    kriteria: 'K9',
    aspek: 'Publikasi ilmiah DTPS dan mahasiswa PBA pada jurnal nasional terakreditasi (SINTA 1–6), jurnal internasional bereputasi, serta luaran HKI / buku ajar / buku ber-ISBN.',
    rujukan: 'Tabel DKPS 24–27 (Publikasi Ilmiah, Sitasi, HKI, Buku), Tautan Artikel SINTA/Garuda/Google Scholar, Sertifikat HKI.',
    targetMin: 'Terdapat publikasi jurnal nasional terakreditasi (SINTA) oleh DTPS dan publikasi jurnal/prosiding bersama mahasiswa.',
    targetUnggul: 'Rasio publikasi SINTA 1–4 / internasional bereputasi tinggi, >= 20% mahasiswa memiliki publikasi sebelum lulus, dan tersedia HKI/buku ajar ber-ISBN.',
    realisasi: 'Publikasi DTPS pada SINTA 3–5 sudah aktif (14 artikel), namun publikasi artikel jurnal yang ditulis bersama mahasiswa PBA baru mencapai 12% dari jumlah lulusan.',
    link: '',
    status: 'Tidak mencapai target',
    rtl: 'Akar masalah: Belum mewajibkan draf artikel ilmiah sebagai syarat pendaftaran munaqasyah skripsi. RTL: Terbitkan kebijakan artikel berbasis skripsi terbit di jurnal prodi/nasional sebagai syarat yudisium.',
    pic: 'Kaprodi PBA & Pengelola Jurnal',
    targetWaktu: '2027-01-31',
    statusRtl: 'Belum Mulai',
  },
];

export function clampAuditItem(item: AuditItem): AuditItem {
  return {
    ...item,
    code: item.code.slice(0, 64),
    groupId: item.groupId.slice(0, 100),
    groupName: item.groupName.slice(0, 200),
    indikatorJudul: item.indikatorJudul.slice(0, 500),
    aspek: item.aspek.slice(0, 2000),
    sumberData: item.sumberData.slice(0, 1000),
    targetTerakreditasi: item.targetTerakreditasi.slice(0, 1000),
    targetUnggul: item.targetUnggul.slice(0, 1000),
    ...(item.targetSiklus !== undefined
      ? { targetSiklus: item.targetSiklus.slice(0, 1000) }
      : {}),
    ...(typeof item.persentaseTargetAkhir === 'number' &&
    !Number.isNaN(item.persentaseTargetAkhir)
      ? {
          persentaseTargetAkhir: Math.min(
            100,
            Math.max(0, Math.round(item.persentaseTargetAkhir))
          ),
        }
      : {}),
    ...(item.pencapaianTargetAkhir !== undefined
      ? { pencapaianTargetAkhir: item.pencapaianTargetAkhir }
      : {}),
    ...(item.keputusanRtm !== undefined ? { keputusanRtm: item.keputusanRtm } : {}),
    realisasi: item.realisasi.slice(0, 4000),
    evidenceLink: item.evidenceLink.slice(0, 1000),
    catatanRtl: item.catatanRtl.slice(0, 4000),
    pic: item.pic.slice(0, 200),
    targetWaktu: item.targetWaktu.slice(0, 30),
  };
}

export function getDefaultItemsForInstrument(
  instrumentId: InstrumentId,
  uid: string,
  cycleId: string = DEFAULT_CYCLE_ID
): Omit<AuditItem, 'updatedAt'>[] {
  const isCustomCycle = Boolean(cycleId && cycleId !== DEFAULT_CYCLE_ID);

  if (instrumentId === 'IAPT' || instrumentId === 'IAPTS') {
    const seed = instrumentId === 'IAPT' ? IAPT_SEED_ITEMS : IAPTS_SEED_ITEMS;
    const defaultPic = INSTRUMENT_CONFIGS[instrumentId].defaultPic;
    return seed.map((raw, index) => {
      const groupObj = KLASTER_GROUPS.find((g) => g.id === raw.klaster);
      const statusRtl: StatusRtl =
        raw.status === 'Tidak mencapai target'
          ? 'Belum Mulai'
          : raw.status === 'mencapai target terakreditasi'
            ? 'Dalam Proses'
            : 'Selesai / Berjalan';
      const defaultPj = inferPjForAuditItem({
        code: raw.id,
        groupId: raw.klaster,
        indikatorJudul: raw.indikatorJudul,
        aspek: raw.aspek,
        pic: defaultPic,
      });
      const item: Omit<AuditItem, 'updatedAt'> = clampAuditItem({
        id: toCycleItemDocId(instrumentId, raw.id, cycleId),
        orgId: ORG_ID,
        instrumentId,
        code: raw.id,
        groupId: raw.klaster,
        groupName: groupObj ? `${groupObj.code}: ${groupObj.name}` : raw.klaster,
        indikatorNo: raw.indikatorNo,
        indikatorJudul: raw.indikatorJudul,
        aspek: raw.aspek,
        sumberData: raw.sumberData,
        sasaran: raw.sasaran,
        targetTerakreditasi: raw.targetTerakreditasi,
        targetUnggul: raw.targetUnggul,
        targetSiklus: '',
        status: raw.status,
        realisasi: raw.realisasi,
        evidenceLink: '',
        catatanRtl: raw.catatan,
        pic: defaultPj,
        targetWaktu: '2027-02-28',
        statusRtl,
        isCustom: false,
        isAudited: true,
        sortOrder: index + 1,
        updatedBy: uid,
      });
      if (isCustomCycle) {
        item.cycleId = cycleId;
      }
      return item;
    });
  }

  return LAMDIK_PBA_SEED_ITEMS.map((raw, index) => {
    const groupObj = KRITERIA_LAMDIK_GROUPS.find((g) => g.id === raw.kriteria);
    const numPart = Number(raw.kriteria.replace(/\D/g, '')) || index + 1;
    const defaultPj = inferPjForAuditItem({
      code: raw.id,
      groupId: raw.kriteria,
      indikatorJudul: groupObj ? groupObj.name : raw.kriteria,
      aspek: raw.aspek,
      pic: raw.pic,
    });
    const item: Omit<AuditItem, 'updatedAt'> = clampAuditItem({
      id: toCycleItemDocId('LAMDIK_PBA', raw.id, cycleId),
      orgId: ORG_ID,
      instrumentId: 'LAMDIK_PBA',
      code: raw.id,
      groupId: raw.kriteria,
      groupName: groupObj ? `${groupObj.code}: ${groupObj.name}` : raw.kriteria,
      indikatorNo: numPart,
      indikatorJudul: groupObj ? groupObj.name : raw.kriteria,
      aspek: raw.aspek,
      sumberData: raw.rujukan,
      sasaran: 'Umum',
      targetTerakreditasi: raw.targetMin,
      targetUnggul: raw.targetUnggul,
      targetSiklus: '',
      status: raw.status,
      realisasi: raw.realisasi,
      evidenceLink: raw.link,
      catatanRtl: raw.rtl,
      pic: defaultPj,
      targetWaktu: raw.targetWaktu,
      statusRtl: raw.statusRtl,
      isCustom: false,
      isAudited: true,
      sortOrder: index + 1,
      updatedBy: uid,
    });
    if (isCustomCycle) {
      item.cycleId = cycleId;
    }
    return item;
  });
}

export function computeInstrumentStats(
  instrumentId: InstrumentId,
  items: AuditItem[]
): InstrumentStats {
  const config = INSTRUMENT_CONFIGS[instrumentId];
  const total = items.length;
  const counts: InstrumentStats['counts'] = {
    'Tidak mencapai target': 0,
    'mencapai target terakreditasi': 0,
    'mencapai target unggul': 0,
    'melampaui target unggul': 0,
    unfilled: 0,
  };

  for (const item of items) {
    if (item.status && STATUS_CATEGORIES.includes(item.status)) {
      counts[item.status] += 1;
    } else {
      counts.unfilled += 1;
    }
  }

  const filled = total - counts.unfilled;
  const filledPct = total > 0 ? Math.round((filled / total) * 100) : 0;
  const compliantCount =
    counts['melampaui target unggul'] +
    counts['mencapai target unggul'] +
    counts['mencapai target terakreditasi'];
  const compliancePct = total > 0 ? Math.round((compliantCount / total) * 100) : 0;

  // Weighted index approximation (Scale 0.00 - 4.00)
  const totalPoints =
    counts['melampaui target unggul'] * 4.0 +
    counts['mencapai target unggul'] * 3.65 +
    counts['mencapai target terakreditasi'] * 3.05 +
    counts['Tidak mencapai target'] * 1.75;
  const ratedTotal = filled > 0 ? filled : 0;
  const lamdikScore = ratedTotal > 0 ? totalPoints / ratedTotal : 0;

  let lamdikPredikat: InstrumentStats['lamdikPredikat'] = 'BELUM MEMENUHI';
  if (counts['Tidak mencapai target'] === 0 && lamdikScore >= 3.61 && filled > 0) {
    lamdikPredikat = 'UNGGUL';
  } else if (lamdikScore >= 3.01) {
    lamdikPredikat = 'BAIK SEKALI';
  } else if (lamdikScore >= 2.0) {
    lamdikPredikat = 'BAIK';
  }

  const byGroup = config.groups.map((grp, idx) => {
    const subset = items.filter((it) => it.groupId === grp.id);
    const groupCounts = {
      'Tidak mencapai target': 0,
      'mencapai target terakreditasi': 0,
      'mencapai target unggul': 0,
      'melampaui target unggul': 0,
      unfilled: 0,
    };

    for (const it of subset) {
      if (it.status && STATUS_CATEGORIES.includes(it.status)) {
        groupCounts[it.status] += 1;
      } else {
        groupCounts.unfilled += 1;
      }
    }

    const gTotal = subset.length;
    const gFilled = gTotal - groupCounts.unfilled;
    const gCompliant =
      groupCounts['melampaui target unggul'] +
      groupCounts['mencapai target unggul'] +
      groupCounts['mencapai target terakreditasi'];
    const gCompliantPct = gTotal > 0 ? Math.round((gCompliant / gTotal) * 100) : 0;

    return {
      no: idx + 1,
      groupId: grp.id,
      groupCode: grp.code,
      groupName: grp.name,
      total: gTotal,
      ...groupCounts,
      filled: gFilled,
      compliantCount: gCompliant,
      compliantPct: gCompliantPct,
    };
  });

  return {
    total,
    filled,
    filledPct,
    counts,
    compliantCount,
    compliancePct,
    lamdikScore,
    lamdikPredikat,
    byGroup,
  };
}
