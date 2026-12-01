import {
  AuditItem,
  InstrumentId,
  RiskDocumentIdentity,
  RiskGovernanceEntry,
  RiskItem,
  RiskLevel,
  RiskSignatoryEntry,
  StatusMitigasiRisiko,
} from '../types';
import {
  DEFAULT_CYCLE_ID,
  ORG_ID,
  inferPjForAuditItem,
} from './instruments';

export const RISK_DOCUMENT_IDENTITY: RiskDocumentIdentity = {
  institusi: "SEKOLAH TINGGI AGAMA ISLAM (STAI) IMAM SYAFI'I CIANJUR",
  periodeEvaluasi: 'Tahun Anggaran / Periode Evaluasi 2025',
  judulDokumen: 'Register Risiko & Evaluasi Capaian Renop',
  nomorDokumen: '001/MR/STAIIS/2025',
  tahunAnggaran: '2025',
  statusDokumen: 'Dokumen Resmi Terkendali',
  dokumenInduk: 'Renstra STAIIS 2025-2029',
  acuanOperasional: 'Renop 2025 (SK No. 156/Ket-SK/STAIIS/VIII/25)',
  tanggalPenetapan: '15 Januari 2025',
  unitPenerbit: 'Lembaga Penjaminan Mutu (LPM)',
};

export const RISK_GOVERNANCE_ROWS: RiskGovernanceEntry[] = [
  {
    unitKerja: 'Pimpinan STAIIS & Senat',
    ruangLingkupRenop: 'Pengarah Kebijakan Strategis Institusi',
    peranManajemenRisiko: 'Risk Executive',
    pejabatPic: "Ketua STAI Imam Syafi'i",
    tupoksiPengendalian: 'Menetapkan kebijakan risiko & toleransi institusi',
  },
  {
    unitKerja: 'Lembaga Penjaminan Mutu (LPM)',
    ruangLingkupRenop: 'Pengendali Standar Mutu & PPEPP',
    peranManajemenRisiko: 'Validator Mutu',
    pejabatPic: "Dr. M. Syafi'i, M.Ag.",
    tupoksiPengendalian: 'Validasi register risiko & rekomendasi audit mutu',
  },
  {
    unitKerja: 'Tim Manajemen Risiko LPM',
    ruangLingkupRenop: 'Fasilitasi, Identifikasi & Pengukuran',
    peranManajemenRisiko: 'Risk Officer',
    pejabatPic: 'Musyfiq Khazin, M.Pd.',
    tupoksiPengendalian: 'Pendampingan penyusunan & pemantauan register risiko',
  },
  {
    unitKerja: 'Bidang I (Akademik & PBA)',
    ruangLingkupRenop: 'Kurikulum OBE, MBKM, Mutu Lulusan & Dosen',
    peranManajemenRisiko: 'Risk Owner',
    pejabatPic: 'Wakil Ketua I / Kaprodi',
    tupoksiPengendalian: 'Mitigasi capaian akademik & serapan lulusan',
  },
  {
    unitKerja: 'Bidang II (Keuangan & SDM)',
    ruangLingkupRenop: 'Kualifikasi Dosen, Finansial & Audit KAP',
    peranManajemenRisiko: 'Risk Owner',
    pejabatPic: 'Wakil Ketua II',
    tupoksiPengendalian: 'Mitigasi rasio dosen S3, JFA Lektor, & kemandirian dana',
  },
  {
    unitKerja: 'Bidang III (Kemahasiswaan & Kerjasama)',
    ruangLingkupRenop: 'Serapan Kerja, Tracer Study & MoU Aktif',
    peranManajemenRisiko: 'Risk Owner',
    pejabatPic: 'Wakil Ketua III',
    tupoksiPengendalian: 'Mitigasi implementasi kerjasama & serapan alumni',
  },
  {
    unitKerja: 'LPPM (Penelitian & PkM)',
    ruangLingkupRenop: 'Riset SINTA, Buku Ajar ISBN & PkM Dakwah',
    peranManajemenRisiko: 'Risk Owner',
    pejabatPic: 'Kepala LPPM',
    tupoksiPengendalian: 'Mitigasi produktivitas publikasi & program PkM',
  },
  {
    unitKerja: "Kepesantrenan & Ma'had",
    ruangLingkupRenop: 'Pengantar Bhs Arab, Ujian Turats & Tahfidz',
    peranManajemenRisiko: 'Risk Owner',
    pejabatPic: 'Direktur Kepesantrenan',
    tupoksiPengendalian: 'Mitigasi kompetensi turats, tahfidz, & akhlak asrama',
  },
];

export const RISK_SIGNATORIES: RiskSignatoryEntry[] = [
  {
    roleLabel: 'RISK OWNER',
    unitSubLabel: 'Penanggung Jawab Sasaran Program / PIC',
    name: 'Moh Musyfiq Khazin, S.H., M.A.',
    idLabel: 'NUPTK. 8548775676130202',
    statusLabel: 'Status: Diverifikasi',
  },
  {
    roleLabel: 'RISK OFFICER',
    unitSubLabel: 'Tim Manajemen Risiko LPM',
    name: 'Musyfiq Khazin, M.Pd.',
    idLabel: 'NIDN: 2125088902',
    statusLabel: 'Status: Ditelaah',
  },
  {
    roleLabel: 'VALIDATOR MUTU',
    unitSubLabel: 'Ketua Lembaga Penjaminan Mutu (LPM)',
    name: "Dr. M. Syafi'i, M.Ag.",
    idLabel: 'NIDN: 2104037501',
    statusLabel: 'Status: Disetujui & Disahkan',
  },
];

export const RISK_CATEGORY_OPTIONS: string[] = [
  '1. Risiko Akademik',
  '2. Risiko SDM & Dosen',
  '3. Risiko Kemahasiswaan & Lulusan',
  '4. Risiko Penelitian & PkM',
  '5. Risiko Keuangan & Tata Kelola',
  '6. Risiko Infrastruktur-TI',
  '7. Risiko Kepatuhan & Akreditasi',
  "8. Risiko Kepesantrenan & Ma'had",
];

export const SPT_TERDAMPAK_OPTIONS: string[] = [
  'Standar Isi & Proses Pembelajaran',
  'Standar Kompetensi Lulusan',
  'Standar Penilaian Pembelajaran',
  'Standar Dosen & Tenaga Kependidikan',
  'Standar Sarana Prasarana & Pengelolaan',
  'Standar Pembiayaan & Akuntabilitas',
  'Standar Penelitian & Pengabdian kepada Masyarakat',
  'Standar Tata Pamong & Penjaminan Mutu',
];

export const STATUS_MITIGASI_OPTIONS: StatusMitigasiRisiko[] = [
  'Belum Dimitigasi',
  'Dalam Mitigasi',
  'Terkendali',
];

export const LIKELIHOOD_LABELS: Record<number, string> = {
  1: '1 - Sangat Jarang',
  2: '2 - Jarang',
  3: '3 - Sedang',
  4: '4 - Sering',
  5: '5 - Hampir Pasti',
};

export const IMPACT_LABELS: Record<number, string> = {
  1: '1 - Sangat Ringan',
  2: '2 - Ringan',
  3: '3 - Sedang',
  4: '4 - Berat',
  5: '5 - Sangat Berat',
};

export const RISK_LEVEL_RANGES: Record<
  RiskLevel,
  { rangeLabel: string; managerialNote: string }
> = {
  Ekstrem: {
    rangeLabel: 'D × K 20–25',
    managerialNote: 'Intervensi darurat Pimpinan, eskalasi langsung ke RTL/ATL & RTM',
  },
  Tinggi: {
    rangeLabel: 'D × K 15–19',
    managerialNote: 'Prioritas utama, alokasi sumber daya lebih besar, pengawasan ketat RTL & ATL',
  },
  Sedang: {
    rangeLabel: 'D × K 8–14',
    managerialNote: 'Pengendalian terjadwal melalui prosedur operasional & monev berkala',
  },
  Rendah: {
    rangeLabel: 'D × K 1–7',
    managerialNote: 'Dikelola melalui prosedur rutin & pemantauan standar unit kerja',
  },
};

export function getRiskScoreMeta(kemungkinan: number, dampak: number): {
  score: number;
  level: RiskLevel;
  rangeLabel: string;
  badgeClass: string;
  cellClass: string;
} {
  const k = Math.min(5, Math.max(1, Math.round(kemungkinan || 1)));
  const d = Math.min(5, Math.max(1, Math.round(dampak || 1)));
  const score = d * k;

  if (score >= 20) {
    return {
      score,
      level: 'Ekstrem',
      rangeLabel: RISK_LEVEL_RANGES.Ekstrem.rangeLabel,
      badgeClass: 'bg-rose-100 text-rose-900 border-rose-300',
      cellClass: 'bg-rose-600 text-white',
    };
  }
  if (score >= 15) {
    return {
      score,
      level: 'Tinggi',
      rangeLabel: RISK_LEVEL_RANGES.Tinggi.rangeLabel,
      badgeClass: 'bg-orange-100 text-orange-900 border-orange-300',
      cellClass: 'bg-orange-500 text-white',
    };
  }
  if (score >= 8) {
    return {
      score,
      level: 'Sedang',
      rangeLabel: RISK_LEVEL_RANGES.Sedang.rangeLabel,
      badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
      cellClass: 'bg-amber-400 text-slate-950',
    };
  }
  return {
    score,
    level: 'Rendah',
    rangeLabel: RISK_LEVEL_RANGES.Rendah.rangeLabel,
    badgeClass: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    cellClass: 'bg-emerald-500 text-white',
  };
}

export function toCycleRiskDocId(
  instrumentId: InstrumentId,
  kodeRisiko: string,
  cycleId: string = DEFAULT_CYCLE_ID
): string {
  const safeCycle = (cycleId || DEFAULT_CYCLE_ID)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 40);
  const safeCode = kodeRisiko.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 56);
  return `RISK__${instrumentId}__${safeCycle}__${safeCode}`.slice(0, 128);
}

export function clampRiskItem(item: RiskItem): RiskItem {
  const clampScale = (n: number) =>
    Math.min(5, Math.max(1, Math.round(Number.isNaN(n) ? 1 : n)));
  return {
    ...item,
    cycleId: (item.cycleId || DEFAULT_CYCLE_ID)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 64),
    kodeRisiko: item.kodeRisiko.slice(0, 64),
    indikatorTerkait: item.indikatorTerkait.slice(0, 64),
    kategoriRisiko: (item.kategoriRisiko || '1. Risiko Akademik').slice(0, 120),
    sptTerdampak: (item.sptTerdampak || 'Standar Tata Pamong & Penjaminan Mutu').slice(0, 200),
    unitKerja: item.unitKerja.slice(0, 150),
    riskOwner: item.riskOwner.slice(0, 150),
    pernyataanRisiko: item.pernyataanRisiko.slice(0, 1000),
    penyebabRisiko: item.penyebabRisiko.slice(0, 1000),
    dampakRisiko: item.dampakRisiko.slice(0, 1000),
    pengendalianEksisting: (item.pengendalianEksisting || '').slice(0, 2000),
    kemungkinan: clampScale(item.kemungkinan),
    dampak: clampScale(item.dampak),
    rencanaMitigasi: item.rencanaMitigasi.slice(0, 2000),
    kemungkinanResidual: clampScale(item.kemungkinanResidual),
    dampakResidual: clampScale(item.dampakResidual),
    pic: item.pic.slice(0, 200),
    targetWaktu: item.targetWaktu.slice(0, 30),
  };
}

interface RawRiskSeed {
  kodeRisiko: string;
  indikatorTerkait: string;
  kategoriRisiko: string;
  sptTerdampak: string;
  unitKerja: string;
  riskOwner: string;
  pernyataanRisiko: string;
  penyebabRisiko: string;
  dampakRisiko: string;
  pengendalianEksisting: string;
  kemungkinan: number;
  dampak: number;
  rencanaMitigasi: string;
  kemungkinanResidual: number;
  dampakResidual: number;
  pic: string;
  targetWaktu: string;
  statusMitigasi: StatusMitigasiRisiko;
}

const IAPT_RISK_SEEDS: RawRiskSeed[] = [
  {
    kodeRisiko: 'MR-IAPT-01',
    indikatorTerkait: 'IAPT-02-A',
    kategoriRisiko: '7. Risiko Kepatuhan & Akreditasi',
    sptTerdampak: 'Standar Tata Pamong & Penjaminan Mutu',
    unitKerja: 'Lembaga Penjaminan Mutu (LPM)',
    riskOwner: "Dr. M. Syafi'i, M.Ag.",
    pernyataanRisiko:
      'Pelaksanaan siklus PPEPP (terutama pengendalian & peningkatan) belum merata antar unit sehingga temuan AMI berulang.',
    penyebabRisiko:
      'Belum seluruh unit memiliki Risk Register operasional dan keterlambatan tindak lanjut RTL pasca-RTM.',
    dampakRisiko:
      'Skor indikator Budaya Mutu dan tata kelola penjaminan mutu institusi tidak mencapai peringkat Unggul.',
    pengendalianEksisting:
      'Audit Mutu Internal (AMI) tahunan dan Rapat Tinjauan Manajemen (RTM) LPM.',
    kemungkinan: 3,
    dampak: 4,
    rencanaMitigasi:
      'Integrasi Register Risiko ke dalam seluruh instrumen AMI, pemantauan RTL bulanan oleh Tim MR LPM, dan verifikasi ATL sebelum RTM.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Tim Manajemen Risiko LPM (Musyfiq Khazin, M.Pd.)',
    targetWaktu: '2026-12-30',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-IAPT-02',
    indikatorTerkait: 'IAPT-06-A',
    kategoriRisiko: '2. Risiko SDM & Dosen',
    sptTerdampak: 'Standar Dosen & Tenaga Kependidikan',
    unitKerja: 'Bidang II (Keuangan & SDM)',
    riskOwner: 'Wakil Ketua II',
    pernyataanRisiko:
      'Rasio dosen berkualifikasi Doktor (S3) dan jabatan fungsional Lektor Kepala belum memenuhi ambang batas Target Akhir Unggul.',
    penyebabRisiko:
      'Masa studi lanjut S3 beberapa dosen tetap masih berlangsung dan pengajuan kenaikan JFA ke LLDikti/Kemenag membutuhkan waktu proses.',
    dampakRisiko:
      'Penilaian klaster SDM dan akuntabilitas dosen tetap institusi tertahan pada kategori Terakreditasi Minimum.',
    pengendalianEksisting:
      'Pendataan BKD/SISTER semesteran dan fasilitasi usulan kenaikan pangkat JFA.',
    kemungkinan: 4,
    dampak: 5,
    rencanaMitigasi:
      'Program beasiswa/izin belajar S3 terarah, pendampingan penyusunan angka kredit JFA Lektor setiap semester, dan percepatan Serdos.',
    kemungkinanResidual: 3,
    dampakResidual: 4,
    pic: 'Wakil Ketua II & Bagian Kepegawaian',
    targetWaktu: '2027-06-30',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-IAPT-03',
    indikatorTerkait: 'IAPT-27-A',
    kategoriRisiko: '5. Risiko Keuangan & Tata Kelola',
    sptTerdampak: 'Standar Pembiayaan & Akuntabilitas',
    unitKerja: 'Bidang II (Keuangan & SDM)',
    riskOwner: 'Wakil Ketua II',
    pernyataanRisiko:
      'Ketergantungan sumber pendanaan pada SPP mahasiswa tinggi dan jadwal audit laporan keuangan oleh KAP berpotensi mundur.',
    penyebabRisiko:
      'Unit usaha/kerja sama penghasil dana non-SPP belum optimal serta penyelarasan pembukuan unit belum tersentralisasi penuh.',
    dampakRisiko:
      'Kemandirian finansial institusi rentan terhadap fluktuasi penerimaan mahasiswa baru dan mengurangi skor akuntabilitas keuangan.',
    pengendalianEksisting:
      'Penyusunan RKAT tahunan dan audit keuangan internal sebelum pemeriksaan KAP.',
    kemungkinan: 3,
    dampak: 4,
    rencanaMitigasi:
      'Diversifikasi sumber dana hibah riset/PkM, pengembangan unit bisnis kampus & wakaf produktif, serta penjadwalan pra-audit keuangan internal sebelum KAP.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Wakil Ketua II & Kepala Bagian Keuangan',
    targetWaktu: '2027-02-28',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-IAPT-04',
    indikatorTerkait: 'IAPT-18-A',
    kategoriRisiko: '4. Risiko Penelitian & PkM',
    sptTerdampak: 'Standar Penelitian & Pengabdian kepada Masyarakat',
    unitKerja: 'LPPM (Penelitian & PkM)',
    riskOwner: 'Kepala LPPM',
    pernyataanRisiko:
      'Produktivitas publikasi dosen pada jurnal terakreditasi SINTA/internasional bereputasi dan buku ajar ber-ISBN belum memenuhi target Renop.',
    penyebabRisiko:
      'Beban pengajaran/struktural dosen cukup padat serta rendahnya kolaborasi riset lintas prodi dan mitra eksternal.',
    dampakRisiko:
      'Klaster Relevansi Penelitian dan Pengabdian kepada Masyarakat (PkM) gagal mencapai target siklus maupun Target Akhir Unggul.',
    pengendalianEksisting:
      'Monev laporan penelitian/PkM internal LPPM setiap akhir semester.',
    kemungkinan: 4,
    dampak: 4,
    rencanaMitigasi:
      'Klinik penulisan artikel SINTA/Scopus per semester, insentif publikasi & penerbitan buku ajar ber-ISBN, serta skema hibah riset & PkM dakwah internal.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Kepala LPPM',
    targetWaktu: '2027-03-31',
    statusMitigasi: 'Belum Dimitigasi',
  },
  {
    kodeRisiko: 'MR-IAPT-05',
    indikatorTerkait: 'IAPT-15-A',
    kategoriRisiko: '3. Risiko Kemahasiswaan & Lulusan',
    sptTerdampak: 'Standar Kompetensi Lulusan',
    unitKerja: 'Bidang III (Kemahasiswaan & Kerjasama)',
    riskOwner: 'Wakil Ketua III',
    pernyataanRisiko:
      'Tingkat respons tracer study alumni dan implementasi aktif MoU/IA (Implementation Arrangement) kemitraan belum mencapai target.',
    penyebabRisiko:
      'Basis data alumni belum terintegrasi penuh secara berkala dan beberapa dokumen MoU belum diturunkan menjadi IA kegiatan nyata.',
    dampakRisiko:
      'Bukti serapan kerja lulusan dan dampak kerja sama eksternal kurang kuat dalam penilaian akreditasi institusi.',
    pengendalianEksisting:
      'Pengisian kuesioner alumni saat pengambilan ijazah dan rekapitulasi MoU tahunan.',
    kemungkinan: 3,
    dampak: 4,
    rencanaMitigasi:
      'Digitalisasi tracer study wajib yudisium/wisuda, penunjukan koordinator IA di setiap prodi, dan evaluasi semesteran MoU aktif.',
    kemungkinanResidual: 2,
    dampakResidual: 2,
    pic: 'Wakil Ketua III & Tim Kerjasama',
    targetWaktu: '2027-01-31',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-IAPT-06',
    indikatorTerkait: 'IAPT-38-A',
    kategoriRisiko: "8. Risiko Kepesantrenan & Ma'had",
    sptTerdampak: 'Standar Kompetensi Lulusan',
    unitKerja: "Kepesantrenan & Ma'had",
    riskOwner: 'Direktur Kepesantrenan',
    pernyataanRisiko:
      'Pencapaian standar diferensiasi misi dalam penguasaan Bahasa Arab, ujian turats, dan tahfidz mahasiswa belum merata di semua angkatan.',
    penyebabRisiko:
      'Latar belakang kemampuan awal bahasa Arab mahasiswa baru bervariasi dan evaluasi berkala ma’had belum terhubung ke sistem akademik.',
    dampakRisiko:
      'Keunggulan khas STAI Imam Syafi’i Cianjur (diferensiasi misi kepesantrenan) berisiko tidak terdokumentasi sebagai capaian unggul.',
    pengendalianEksisting:
      'Pembinaan ma’had terjadwal, halaqah tahfidz, dan ujian akhir turats tingkat.',
    kemungkinan: 3,
    dampak: 3,
    rencanaMitigasi:
      'Program matrikulasi bahasa Arab intensif semester awal, standarisasi rubrik ujian turats & tahfidz, serta sinkronisasi nilai ma’had ke SIAKAD.',
    kemungkinanResidual: 2,
    dampakResidual: 2,
    pic: "Direktur Kepesantrenan & Pengasuh Ma'had",
    targetWaktu: '2027-02-15',
    statusMitigasi: 'Terkendali',
  },
  {
    kodeRisiko: 'MR-IAPT-07',
    indikatorTerkait: 'IAPT-28-A',
    kategoriRisiko: '6. Risiko Infrastruktur-TI',
    sptTerdampak: 'Standar Sarana Prasarana & Pengelolaan',
    unitKerja: 'Bidang II (Keuangan & SDM)',
    riskOwner: 'Wakil Ketua II & Unit TI/PDDIKTI',
    pernyataanRisiko:
      'Ketergantungan sistem informasi akademik pada infrastruktur tunggal berisiko menimbulkan gangguan layanan administrasi dan pelaporan PDDIKTI.',
    penyebabRisiko:
      'Arsitektur server SIAKAD masih terpusat secara lokal, alur pengelolaan akun & KRS-KHS sebagian masih manual, serta belum memiliki backup otomatis cloud.',
    dampakRisiko:
      'Terhambatnya layanan administrasi akademik, munculnya pekerjaan manual berulang, serta keterlambatan pelaporan PDDIKTI dan pengelolaan akun.',
    pengendalianEksisting:
      'Backup berkala database SIAKAD dan operator feeder PDDIKTI manual menjelang tenggat pelaporan.',
    kemungkinan: 4,
    dampak: 4,
    rencanaMitigasi:
      'Migrasi server SIAKAD ke arsitektur cloud terkelola beserta modul KRS-KHS terintegrasi, otomasi manajemen akun, dan sinkronisasi feeder PDDIKTI terjadwal.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Kepala Unit TI & Operator PDDIKTI',
    targetWaktu: '2026-11-30',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-IAPT-08',
    indikatorTerkait: 'IAPT-11-A',
    kategoriRisiko: '1. Risiko Akademik',
    sptTerdampak: 'Standar Isi & Proses Pembelajaran',
    unitKerja: 'Bidang I (Akademik & PBA)',
    riskOwner: 'Wakil Ketua I / Kaprodi',
    pernyataanRisiko:
      'Ketidakselarasan rancangan pembelajaran (RPS OBE) dan ketercapaian CPL mata kuliah terhadap standar akreditasi DIK/BAN-PT.',
    penyebabRisiko:
      'Pemutakhiran RPS dosen belum sepenuhnya memetakan indikator CPMK–CPL secara konsisten dan perubahan regulasi instrumen akreditasi.',
    dampakRisiko:
      'Ketidakselarasan pembelajaran dengan standar akreditasi DIK/BAN-PT serta penurunan efektivitas capaian pembelajaran program studi.',
    pengendalianEksisting:
      'Monev berkala ketercapaian CPL dan audit RPS OBE setiap awal semester oleh LPM/GKM.',
    kemungkinan: 3,
    dampak: 3,
    rencanaMitigasi:
      'Audit RPS OBE wajib sebelum perkuliahan, pelatihan penyusunan perangkat pembelajaran berbasis capaian, dan monev ketercapaian CPL tiap akhir semester.',
    kemungkinanResidual: 2,
    dampakResidual: 2,
    pic: 'Wakil Ketua I & Gugus Kendali Mutu (GKM)',
    targetWaktu: '2027-01-31',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-IAPT-09',
    indikatorTerkait: 'IAPT-13-A',
    kategoriRisiko: '1. Risiko Akademik',
    sptTerdampak: 'Standar Kompetensi Lulusan',
    unitKerja: 'Bidang I (Akademik & PBA)',
    riskOwner: 'Wakil Ketua I / Kaprodi',
    pernyataanRisiko:
      'Variasi standar penilaian tugas akhir dan kompetensi lulusan antarpenguji berisiko menurunkan konsistensi mutu kelulusan.',
    penyebabRisiko:
      'Perbedaan interpretasi bobot penilaian ujian akhir antar dosen penguji dan belum seragamnya instrumen asesmen kompetensi lulusan.',
    dampakRisiko:
      'Penurunan daya saing lulusan dan fluktuasi capaian kompetensi lulusan antar periode wisuda.',
    pengendalianEksisting:
      'Standardisasi rubrik penilaian tugas akhir dan berita acara ujian munaqasyah prodi.',
    kemungkinan: 2,
    dampak: 3,
    rencanaMitigasi:
      'Standardisasi rubrik penilaian tugas akhir berbasis OBE di seluruh prodi serta kalibrasi tim penguji sebelum sidang munaqasyah.',
    kemungkinanResidual: 1,
    dampakResidual: 2,
    pic: 'Kaprodi & GKM Program Studi',
    targetWaktu: '2027-02-28',
    statusMitigasi: 'Terkendali',
  },
];

const IAPTS_RISK_SEEDS: RawRiskSeed[] = [
  {
    kodeRisiko: 'MR-ASH-01',
    indikatorTerkait: 'IAPTS-05-A',
    kategoriRisiko: '1. Risiko Akademik',
    sptTerdampak: 'Standar Isi & Proses Pembelajaran',
    unitKerja: 'Bidang I (Akademik & PBA)',
    riskOwner: 'Wakil Ketua I / Kaprodi',
    pernyataanRisiko:
      'Implementasi kurikulum OBE dan keselarasan pembelajaran MBKM di Prodi Ahwal Al-Syakhshiyyah (ASH) belum seragam dengan standar akreditasi DIK/BAN-PT.',
    penyebabRisiko:
      'Sebagian RPS belum memuat pemetaan CPL–CPMK berbasis OBE secara eksplisit serta keterbatasan mitra magang peradilan agama/KUA.',
    dampakRisiko:
      'Ketidakselarasan pembelajaran dengan standar akreditasi DIK/BAN-PT dan ketercapaian CPL Hukum Keluarga Islam kurang terukur.',
    pengendalianEksisting:
      'Monev berkala ketercapaian CPL dan audit RPS OBE sebelum perkuliahan oleh GKM ASH.',
    kemungkinan: 3,
    dampak: 3,
    rencanaMitigasi:
      'Lokakarya penyelarasan RPS OBE semesteran bersama GKM Prodi ASH dan perluasan IA magang ke Pengadilan Agama, KUA, dan LBH.',
    kemungkinanResidual: 2,
    dampakResidual: 2,
    pic: 'Kaprodi S1 ASH & GKM ASH',
    targetWaktu: '2027-01-30',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-ASH-02',
    indikatorTerkait: 'IAPTS-06-A',
    kategoriRisiko: '2. Risiko SDM & Dosen',
    sptTerdampak: 'Standar Dosen & Tenaga Kependidikan',
    unitKerja: 'Bidang II (Keuangan & SDM)',
    riskOwner: 'Wakil Ketua II',
    pernyataanRisiko:
      'Jumlah DTPS Prodi ASH berkualifikasi Doktor (S3) linier Hukum Islam/ASH dan berjabatan Lektor masih di bawah target Unggul.',
    penyebabRisiko:
      'Keterbatasan kandidat dosen S3 Hukum Keluarga di wilayah sekitar dan antrean proses pengusulan JFA Lektor.',
    dampakRisiko:
      'Skor sumber daya dosen tetap program studi IAPTS 5.1 belum dapat menembus kategori Unggul.',
    pengendalianEksisting:
      'Pemantauan progres studi S3 DTPS dan pengumpulan berkas PAK tiap semester.',
    kemungkinan: 4,
    dampak: 5,
    rencanaMitigasi:
      'Akselerasi tugas belajar S3 DTPS ASH, pendampingan penyusunan berkas JFA Lektor & Serdos, serta rekrutmen dosen linier berkualifikasi Doktor.',
    kemungkinanResidual: 3,
    dampakResidual: 4,
    pic: 'Wakil Ketua II & Kaprodi S1 ASH',
    targetWaktu: '2027-06-30',
    statusMitigasi: 'Belum Dimitigasi',
  },
  {
    kodeRisiko: 'MR-ASH-03',
    indikatorTerkait: 'IAPTS-15-D',
    kategoriRisiko: '3. Risiko Kemahasiswaan & Lulusan',
    sptTerdampak: 'Standar Kompetensi Lulusan',
    unitKerja: 'Bidang III (Kemahasiswaan & Kerjasama)',
    riskOwner: 'Wakil Ketua III',
    pernyataanRisiko:
      'Masa tunggu lulusan S1 ASH mendapat kerja di bidang hukum keluarga/pendidikan/keagamaan dan pelacakan tracer study belum mencapai target.',
    penyebabRisiko:
      'Belum optimalnya jejaring alumni ASH dan kurangnya sertifikasi kompetensi pendukung (mediator/advokasi keluarga/hisab rukyat).',
    dampakRisiko:
      'Penurunan daya saing lulusan dan temuan capaian serapan kerja alumni Prodi ASH pada evaluasi IAPTS 5.1.',
    pengendalianEksisting:
      'Pendataan alumni saat yudisium dan pembekalan kompetensi praktik peradilan agama.',
    kemungkinan: 3,
    dampak: 4,
    rencanaMitigasi:
      'Penyelenggaraan pelatihan paralegal & mediator syariah bagi mahasiswa tingkat akhir serta tracer study digital rutin 6 bulan pasca-lulus.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Wakil Ketua III & Kaprodi S1 ASH',
    targetWaktu: '2027-02-28',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-ASH-04',
    indikatorTerkait: 'IAPTS-18-A',
    kategoriRisiko: '4. Risiko Penelitian & PkM',
    sptTerdampak: 'Standar Penelitian & Pengabdian kepada Masyarakat',
    unitKerja: 'LPPM (Penelitian & PkM)',
    riskOwner: 'Kepala LPPM',
    pernyataanRisiko:
      'Luaran penelitian bersama mahasiswa (skripsi terpublikasi SINTA) dan buku ajar hukum keluarga Islam ber-ISBN masih rendah.',
    penyebabRisiko:
      'Mahasiswa belum diwajibkan menyusun artikel ilmiah sebagai syarat yudisium dan keterbatasan pendanaan publikasi jurnal SINTA.',
    dampakRisiko:
      'Indikator keterlibatan mahasiswa dalam penelitian/PkM dosen dan publikasi ilmiah Prodi ASH tidak tercapai.',
    pengendalianEksisting:
      'Klinik bimbingan penulisan artikel ilmiah Prodi ASH bekerja sama dengan LPPM.',
    kemungkinan: 4,
    dampak: 4,
    rencanaMitigasi:
      'Kewajiban submit artikel hasil skripsi ke jurnal terakreditasi sebelum yudisium dan pendampingan hibah buku ajar dosen ASH.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Kepala LPPM & Kaprodi S1 ASH',
    targetWaktu: '2027-03-15',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-ASH-05',
    indikatorTerkait: 'IAPTS-37-A',
    kategoriRisiko: "8. Risiko Kepesantrenan & Ma'had",
    sptTerdampak: 'Standar Kompetensi Lulusan',
    unitKerja: "Kepesantrenan & Ma'had",
    riskOwner: 'Direktur Kepesantrenan',
    pernyataanRisiko:
      'Kompetensi membaca kitab turats fiqh munakahat/mawaris dan pengantar bahasa Arab mahasiswa ASH berisiko tidak memenuhi standar kelulusan.',
    penyebabRisiko:
      'Intensitas bimbingan baca kitab kuning dan praktik berbahasa Arab belum merata di luar jam perkuliahan reguler.',
    dampakRisiko:
      'Kekhasan keilmuan syariah berbasis turats pada Prodi ASH melemah dan memengaruhi mutu tugas akhir.',
    pengendalianEksisting:
      'Ujian komprehensif turats fiqh klasik dan halaqah bahasa Arab di ma’had.',
    kemungkinan: 2,
    dampak: 3,
    rencanaMitigasi:
      'Integrasi ujian komprehensif turats fiqh klasik sebagai prasyarat seminar proposal skripsi serta halaqah bahasa Arab di ma’had.',
    kemungkinanResidual: 1,
    dampakResidual: 2,
    pic: "Direktur Kepesantrenan & Dosen Pengampu Turats ASH",
    targetWaktu: '2027-01-20',
    statusMitigasi: 'Terkendali',
  },
  {
    kodeRisiko: 'MR-ASH-06',
    indikatorTerkait: 'IAPTS-26-A',
    kategoriRisiko: '6. Risiko Infrastruktur-TI',
    sptTerdampak: 'Standar Sarana Prasarana & Pengelolaan',
    unitKerja: 'Bidang II (Keuangan & SDM)',
    riskOwner: 'Wakil Ketua II & Unit TI/PDDIKTI',
    pernyataanRisiko:
      'Keterbatasan infrastruktur SIAKAD tunggal berisiko menghambat layanan administrasi KRS–KHS Prodi ASH dan pelaporan PDDIKTI.',
    penyebabRisiko:
      'Pengelolaan modul KRS–KHS serta sinkronisasi data mahasiswa ASH ke feeder PDDIKTI masih bergantung pada proses manual dan server lokal.',
    dampakRisiko:
      'Terhambatnya layanan administrasi prodi, munculnya pekerjaan manual, serta keterlambatan pelaporan PDDIKTI dan pengelolaan akun.',
    pengendalianEksisting:
      'Migrasi server SIAKAD ke arsitektur cloud terkelola beserta modul KRS-KHS dan audit data mahasiswa tiap awal semester.',
    kemungkinan: 4,
    dampak: 4,
    rencanaMitigasi:
      'Penyelesaian migrasi server SIAKAD ke cloud terkelola beserta modul KRS-KHS penuh dan otomasi validasi akun & pelaporan PDDIKTI Prodi ASH.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Unit TI & Staf Administrasi Prodi ASH',
    targetWaktu: '2026-12-15',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-ASH-07',
    indikatorTerkait: 'IAPTS-13-A',
    kategoriRisiko: '1. Risiko Akademik',
    sptTerdampak: 'Standar Kompetensi Lulusan',
    unitKerja: 'Bidang I (Akademik & PBA)',
    riskOwner: 'Kaprodi S1 ASH',
    pernyataanRisiko:
      'Fluktuasi capaian mutu tugas akhir mahasiswa Hukum Keluarga Islam akibat standar penilaian penguji yang belum sepenuhnya terkalibrasi.',
    penyebabRisiko:
      'Belum seragamnya bobot rubrik asesmen antara aspek metodologi hukum syariah dan penulisan ilmiah.',
    dampakRisiko:
      'Penurunan daya saing lulusan dan fluktuasi capaian kompetensi akhir lulusan Prodi ASH.',
    pengendalianEksisting:
      'Standardisasi rubrik penilaian tugas akhir dan review proposal oleh tim penguji prodi.',
    kemungkinan: 2,
    dampak: 3,
    rencanaMitigasi:
      'Penerapan baku rubrik penilaian tugas akhir Prodi ASH dan evaluasi hasil capaian CPL lulusan per periode yudisium.',
    kemungkinanResidual: 1,
    dampakResidual: 2,
    pic: 'Kaprodi S1 ASH & GKM ASH',
    targetWaktu: '2027-01-31',
    statusMitigasi: 'Terkendali',
  },
];

const LAMDIK_PBA_RISK_SEEDS: RawRiskSeed[] = [
  {
    kodeRisiko: 'MR-PBA-01',
    indikatorTerkait: 'K2.3',
    kategoriRisiko: '7. Risiko Kepatuhan & Akreditasi',
    sptTerdampak: 'Standar Tata Pamong & Penjaminan Mutu',
    unitKerja: 'Bidang III (Kemahasiswaan & Kerjasama)',
    riskOwner: 'Wakil Ketua III',
    pernyataanRisiko:
      'Realisasi Implementation Arrangement (IA) kerja sama internasional PBA (Timur Tengah/ASEAN) belum berjalan aktif setelah penandatanganan MoU.',
    penyebabRisiko:
      'Belum adanya jadwal agenda visiting lecture / joint seminar tahunan yang mengikat dengan mitra luar negeri.',
    dampakRisiko:
      'Elemen K2.3 (Kerjasama Tridharma Internasional) menjadi temuan AMI LAMDIK 3.0 dan menahan proyeksi predikat Unggul.',
    pengendalianEksisting:
      'Inventarisasi dokumen MoU aktif dan komunikasi berkala dengan mitra luar negeri.',
    kemungkinan: 4,
    dampak: 4,
    rencanaMitigasi:
      'Penjadwalan kuliah umum daring/luring bersama dosen mitra Timur Tengah/ASEAN dan pertukaran artikel jurnal berbahasa Arab.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Kaprodi PBA & Bagian Kerjasama (Waket III)',
    targetWaktu: '2027-03-01',
    statusMitigasi: 'Belum Dimitigasi',
  },
  {
    kodeRisiko: 'MR-PBA-02',
    indikatorTerkait: 'K4.2',
    kategoriRisiko: '2. Risiko SDM & Dosen',
    sptTerdampak: 'Standar Dosen & Tenaga Kependidikan',
    unitKerja: 'Bidang II (Keuangan & SDM)',
    riskOwner: 'Wakil Ketua II',
    pernyataanRisiko:
      'Persentase DTPS Prodi PBA dengan jabatan fungsional Lektor/Lektor Kepala, Sertifikasi Pendidik (Serdos), dan kualifikasi Doktor (S3) belum memenuhi ambang Unggul LAMDIK.',
    penyebabRisiko:
      'Beberapa DTPS baru memenuhi masa kerja pengajuan Serdos dan 2 dosen masih menyelesaikan studi doktoral S3 PBA.',
    dampakRisiko:
      'Bobot skor Kriteria 4 (SDM DTPS) turun dan berpotensi menghambat pencapaian skor indeks LAMDIK >= 3,61.',
    pengendalianEksisting:
      'Pemutakhiran data SISTER/BKD dan pendampingan administrasi PAK dosen PBA.',
    kemungkinan: 4,
    dampak: 5,
    rencanaMitigasi:
      'Pendampingan pengisian BKD/SISTER untuk Serdos gelombang berjalan, monitoring progres disertasi 2 DTPS S3, dan fasilitasi usulan Lektor.',
    kemungkinanResidual: 3,
    dampakResidual: 3,
    pic: 'Wakil Ketua II & Kepegawaian',
    targetWaktu: '2027-03-30',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-PBA-03',
    indikatorTerkait: 'K6.1',
    kategoriRisiko: '1. Risiko Akademik',
    sptTerdampak: 'Standar Isi & Proses Pembelajaran',
    unitKerja: 'Bidang I (Akademik & PBA)',
    riskOwner: 'Wakil Ketua I / Kaprodi',
    pernyataanRisiko:
      'Ketidakselarasan rancangan RPS OBE-MBKM dan konsistensi pengantar Bahasa Arab aktif di kelas dengan standar akreditasi LAMDIK/BAN-PT.',
    penyebabRisiko:
      'Perlu pengawasan rutin atas penerapan Bi’ah Lughawiyah di kelas non-keterampilan bahasa dan pemutakhiran RPS dosen.',
    dampakRisiko:
      'Ketidakselarasan pembelajaran dengan standar akreditasi DIK/LAMDIK dan capaian kemahiran berbahasa Arab (TOAFL/IMLA) mahasiswa tidak meningkat.',
    pengendalianEksisting:
      'Monev berkala ketercapaian CPL dan audit RPS OBE sebelum awal perkuliahan oleh GKM PBA.',
    kemungkinan: 3,
    dampak: 3,
    rencanaMitigasi:
      'Audit kelengkapan RPS OBE sebelum awal perkuliahan, monitoring perkuliahan berbahasa Arab oleh GKM PBA, dan evaluasi hasil belajar berbasis proyek.',
    kemungkinanResidual: 2,
    dampakResidual: 2,
    pic: 'Wakil Ketua I & Kaprodi S1 PBA',
    targetWaktu: '2027-01-31',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-PBA-04',
    indikatorTerkait: 'K7.1',
    kategoriRisiko: '4. Risiko Penelitian & PkM',
    sptTerdampak: 'Standar Penelitian & Pengabdian kepada Masyarakat',
    unitKerja: 'LPPM (Penelitian & PkM)',
    riskOwner: 'Kepala LPPM',
    pernyataanRisiko:
      'Jumlah publikasi jurnal SINTA 1–3, prosiding internasional berbahasa Arab, dan buku ajar PBA ber-ISBN belum memenuhi target Unggul Kriteria 7 & 8.',
    penyebabRisiko:
      'Kolaborasi penelitian dan PkM dosen PBA bersama mahasiswa masih didominasi skala lokal dengan luaran yang belum terindeks.',
    dampakRisiko:
      'Kriteria Penelitian, PkM, dan Luaran Tridharma (K7–K9) kurang kompetitif untuk peringkat Unggul LAMDIK.',
    pengendalianEksisting:
      'Monev luaran hibah riset internal LPPM dan penerbitan buku ajar berbasis RPS.',
    kemungkinan: 4,
    dampak: 4,
    rencanaMitigasi:
      'Skema riset kolaboratif DTPS-mahasiswa bertema pembelajaran Bahasa Arab, penerbitan buku ajar ber-ISBN berbasis RPS, dan klinik submit jurnal SINTA.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Kepala LPPM & Koordinator Riset PBA',
    targetWaktu: '2027-03-15',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-PBA-05',
    indikatorTerkait: 'K3.2',
    kategoriRisiko: "8. Risiko Kepesantrenan & Ma'had",
    sptTerdampak: 'Standar Kompetensi Lulusan',
    unitKerja: "Kepesantrenan & Ma'had",
    riskOwner: 'Direktur Kepesantrenan',
    pernyataanRisiko:
      'Konsistensi Bi’ah Lughawiyah, pembinaan ujian turats, serta capaian hafalan Al-Qur’an (Tahfidz) mahasiswa PBA di asrama dapat menurun saat masa PPL/KKN.',
    penyebabRisiko:
      'Mahasiswa tingkat akhir berpindah lokasi ke madrasah/pesantren mitra PPL sehingga pemantauan rutin ma’had terputus.',
    dampakRisiko:
      'Target sertifikasi kompetensi bahasa Arab (TOAFL), turats, dan tahfidz lulusan PBA tidak terpenuhi 100%.',
    pengendalianEksisting:
      'Jadwal setoran tahfidz dan evaluasi turats hybrid selama masa PPL/KKN.',
    kemungkinan: 3,
    dampak: 3,
    rencanaMitigasi:
      'Penjadwalan setoran tahfidz dan evaluasi turats daring/hybrid selama masa PPL serta uji kelayakan bahasa Arab sebelum ujian munaqasyah.',
    kemungkinanResidual: 2,
    dampakResidual: 2,
    pic: "Direktur Kepesantrenan & Pembina Bi'ah Lughawiyah",
    targetWaktu: '2027-02-15',
    statusMitigasi: 'Terkendali',
  },
  {
    kodeRisiko: 'MR-PBA-06',
    indikatorTerkait: 'K2.2',
    kategoriRisiko: '7. Risiko Kepatuhan & Akreditasi',
    sptTerdampak: 'Standar Tata Pamong & Penjaminan Mutu',
    unitKerja: 'Tim Manajemen Risiko LPM',
    riskOwner: 'Musyfiq Khazin, M.Pd.',
    pernyataanRisiko:
      'Dokumentasi pengendalian problematika (السيطرة على الاشكاليات) dan bukti fisik Drive di level Prodi PBA belum seluruhnya terhubung dengan Register Risiko.',
    penyebabRisiko:
      'Pengisian bukti perbaikan pasca-AMI masih dilakukan terpisah antara folder Drive unit dan register risiko LPM.',
    dampakRisiko:
      'Jejak audit berbasis risiko pada Elemen K2.2 berisiko kurang sinkron saat asesmen lapangan LAMDIK.',
    pengendalianEksisting:
      'Penautan langsung folder eviden Drive pada lembar kerja AMI Prodi PBA.',
    kemungkinan: 2,
    dampak: 3,
    rencanaMitigasi:
      'Penautan langsung kode elemen LAMDIK pada Register Risiko Prodi PBA dan telaah berkala oleh Risk Officer LPM sebelum RTM.',
    kemungkinanResidual: 1,
    dampakResidual: 2,
    pic: 'Tim Manajemen Risiko LPM & GKM PBA',
    targetWaktu: '2026-12-20',
    statusMitigasi: 'Terkendali',
  },
  {
    kodeRisiko: 'MR-PBA-07',
    indikatorTerkait: 'K5.2',
    kategoriRisiko: '6. Risiko Infrastruktur-TI',
    sptTerdampak: 'Standar Sarana Prasarana & Pengelolaan',
    unitKerja: 'Bidang II (Keuangan & SDM)',
    riskOwner: 'Wakil Ketua II & Unit TI/PDDIKTI',
    pernyataanRisiko:
      'Ketergantungan sistem tunggal SIAKAD berisiko menghambat layanan administrasi akademik Prodi PBA dan memicu keterlambatan pelaporan PDDIKTI.',
    penyebabRisiko:
      'Modul KRS-KHS dan pengelolaan akun mahasiswa/dosen PBA belum berjalan pada arsitektur cloud terkelola dengan sinkronisasi PDDIKTI otomatis.',
    dampakRisiko:
      'Terhambatnya layanan administrasi akademik, munculnya pekerjaan manual, serta keterlambatan pelaporan PDDIKTI dan pengelolaan akun.',
    pengendalianEksisting:
      'Migrasi server SIAKAD ke arsitektur cloud terkelola beserta modul KRS-KHS dan validasi data PDDIKTI Prodi PBA.',
    kemungkinan: 4,
    dampak: 4,
    rencanaMitigasi:
      'Finalisasi migrasi server SIAKAD ke cloud terkelola beserta modul KRS-KHS dan otomasi verifikasi pelaporan PDDIKTI Prodi PBA.',
    kemungkinanResidual: 2,
    dampakResidual: 3,
    pic: 'Unit TI & Staf Administrasi Prodi PBA',
    targetWaktu: '2026-12-15',
    statusMitigasi: 'Dalam Mitigasi',
  },
  {
    kodeRisiko: 'MR-PBA-08',
    indikatorTerkait: 'K9.1',
    kategoriRisiko: '1. Risiko Akademik',
    sptTerdampak: 'Standar Kompetensi Lulusan',
    unitKerja: 'Bidang I (Akademik & PBA)',
    riskOwner: 'Kaprodi S1 PBA',
    pernyataanRisiko:
      'Fluktuasi capaian mutu tugas akhir (skripsi berbahasa Arab) dan daya saing lulusan PBA antarangkatan.',
    penyebabRisiko:
      'Belum seragamnya pembobotan rubrik asesmen kebahasaan Arab dan metodologi riset pada ujian munaqasyah.',
    dampakRisiko:
      'Penurunan daya saing lulusan dan fluktuasi capaian kompetensi lulusan PBA.',
    pengendalianEksisting:
      'Standardisasi rubrik penilaian tugas akhir dan uji kelayakan bahasa Arab pra-sidang.',
    kemungkinan: 2,
    dampak: 3,
    rencanaMitigasi:
      'Penerapan rubrik penilaian tugas akhir terstandar dan evaluasi berkala ketercapaian CPL lulusan Prodi PBA.',
    kemungkinanResidual: 1,
    dampakResidual: 2,
    pic: 'Kaprodi S1 PBA & GKM PBA',
    targetWaktu: '2027-01-31',
    statusMitigasi: 'Terkendali',
  },
];

const SEED_LOOKUP: Map<string, RawRiskSeed> = new Map(
  [...IAPT_RISK_SEEDS, ...IAPTS_RISK_SEEDS, ...LAMDIK_PBA_RISK_SEEDS].map((s) => [
    s.kodeRisiko,
    s,
  ])
);

const SEED_BY_INSTRUMENT_AND_INDICATOR: Map<string, RawRiskSeed> = new Map([
  ...IAPT_RISK_SEEDS.map((s) => [`IAPT::${s.indikatorTerkait}`, s] as const),
  ...IAPTS_RISK_SEEDS.map((s) => [`IAPTS::${s.indikatorTerkait}`, s] as const),
  ...LAMDIK_PBA_RISK_SEEDS.map(
    (s) => [`LAMDIK_PBA::${s.indikatorTerkait}`, s] as const
  ),
]);

function inferRiskMetadataFromAuditItem(item: AuditItem): {
  kategoriRisiko: string;
  sptTerdampak: string;
  unitKerja: string;
  riskOwner: string;
} {
  const hay = `${item.groupName} ${item.indikatorJudul} ${item.aspek} ${item.sumberData}`.toLowerCase();

  let kategoriRisiko = '1. Risiko Akademik';
  let sptTerdampak = 'Standar Isi & Proses Pembelajaran';
  let unitKerja = 'Bidang I (Akademik & PBA)';
  let riskOwner = 'Wakil Ketua I / Kaprodi';

  if (
    /siakad|pd-dikti|pddikti|feeder|tik|sistem informasi|server|infrastruktur|digital|ojs/.test(
      hay
    )
  ) {
    kategoriRisiko = '6. Risiko Infrastruktur-TI';
    sptTerdampak = 'Standar Sarana Prasarana & Pengelolaan';
    unitKerja = 'Bidang II (Keuangan & SDM)';
    riskOwner = 'Wakil Ketua II & Unit TI/PDDIKTI';
  } else if (
    /penelitian|pkm|riset|publikasi|sinta|isbn|hki|pengabdian|tahqiq/.test(hay)
  ) {
    kategoriRisiko = '4. Risiko Penelitian & PkM';
    sptTerdampak = 'Standar Penelitian & Pengabdian kepada Masyarakat';
    unitKerja = 'LPPM (Penelitian & PkM)';
    riskOwner = 'Kepala LPPM';
  } else if (
    /dosen|dtps|dtpr|tendik|jfa|serdos|kualifikasi|bkd|ewmp|sumber daya manusia/.test(
      hay
    )
  ) {
    kategoriRisiko = '2. Risiko SDM & Dosen';
    sptTerdampak = 'Standar Dosen & Tenaga Kependidikan';
    unitKerja = 'Bidang II (Keuangan & SDM)';
    riskOwner = 'Wakil Ketua II';
  } else if (/keuangan|dana|anggaran|rkat|kap|usaha|pembiayaan|akuntansi/.test(hay)) {
    kategoriRisiko = '5. Risiko Keuangan & Tata Kelola';
    sptTerdampak = 'Standar Pembiayaan & Akuntabilitas';
    unitKerja = 'Bidang II (Keuangan & SDM)';
    riskOwner = 'Wakil Ketua II';
  } else if (
    /kepesantrenan|ma'had|mahad|tahfidz|turats|asrama|bi'ah|lughawiyah|diferensiasi/.test(
      hay
    )
  ) {
    kategoriRisiko = "8. Risiko Kepesantrenan & Ma'had";
    sptTerdampak = 'Standar Kompetensi Lulusan';
    unitKerja = "Kepesantrenan & Ma'had";
    riskOwner = 'Direktur Kepesantrenan';
  } else if (
    /lulusan|alumni|tracer|mahasiswa|pmb|masa studi|ipk|pmtk|pks|putus studi|kemahasiswaan/.test(
      hay
    )
  ) {
    kategoriRisiko = '3. Risiko Kemahasiswaan & Lulusan';
    sptTerdampak = 'Standar Kompetensi Lulusan';
    unitKerja = 'Bidang III (Kemahasiswaan & Kerjasama)';
    riskOwner = 'Wakil Ketua III';
  } else if (
    /spmi|ppepp|ami|akreditasi|tata pamong|statuta|otk|kerjasama|mou|gug|integritas|risiko|budaya mutu/.test(
      hay
    )
  ) {
    kategoriRisiko = '7. Risiko Kepatuhan & Akreditasi';
    sptTerdampak = 'Standar Tata Pamong & Penjaminan Mutu';
    unitKerja = 'Lembaga Penjaminan Mutu (LPM)';
    riskOwner = "Dr. M. Syafi'i, M.Ag.";
  } else if (/penilaian|rubrik|cpmk|evaluasi hasil belajar/.test(hay)) {
    kategoriRisiko = '1. Risiko Akademik';
    sptTerdampak = 'Standar Penilaian Pembelajaran';
    unitKerja = 'Bidang I (Akademik & PBA)';
    riskOwner = 'Wakil Ketua I / Kaprodi';
  }

  return { kategoriRisiko, sptTerdampak, unitKerja, riskOwner };
}

export function buildDefaultRiskForAuditItem(
  item: AuditItem,
  uid: string,
  cycleId: string = DEFAULT_CYCLE_ID,
  sortOrder?: number,
  kodeRisikoOverride?: string
): Omit<RiskItem, 'updatedAt'> {
  const safeCycle = (cycleId || DEFAULT_CYCLE_ID)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);
  const seed = SEED_BY_INSTRUMENT_AND_INDICATOR.get(
    `${item.instrumentId}::${item.code}`
  );
  const sanitizedItemCode = item.code.replace(/[^a-zA-Z0-9._-]/g, '_');
  const kodeRisiko = (
    kodeRisikoOverride || `MR-${sanitizedItemCode}`
  )
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .slice(0, 64);

  if (seed) {
    return clampRiskItem({
      id: toCycleRiskDocId(item.instrumentId, kodeRisiko, safeCycle),
      orgId: ORG_ID,
      instrumentId: item.instrumentId,
      cycleId: safeCycle,
      kodeRisiko,
      indikatorTerkait: item.code,
      kategoriRisiko: seed.kategoriRisiko,
      sptTerdampak: seed.sptTerdampak,
      unitKerja: seed.unitKerja,
      riskOwner: seed.riskOwner,
      pernyataanRisiko: seed.pernyataanRisiko,
      penyebabRisiko: seed.penyebabRisiko,
      dampakRisiko: seed.dampakRisiko,
      pengendalianEksisting: seed.pengendalianEksisting,
      kemungkinan: seed.kemungkinan,
      dampak: seed.dampak,
      rencanaMitigasi: seed.rencanaMitigasi,
      kemungkinanResidual: seed.kemungkinanResidual,
      dampakResidual: seed.dampakResidual,
      pic: seed.pic,
      targetWaktu: seed.targetWaktu,
      statusMitigasi: seed.statusMitigasi,
      isCustom: false,
      sortOrder: sortOrder ?? item.sortOrder ?? 1,
      updatedBy: uid,
    });
  }

  const inferred = inferRiskMetadataFromAuditItem(item);
  const targetRef = (item.targetSiklus || item.targetUnggul || 'standar unggul').trim();

  let kemungkinan = 3;
  let dampak = 3;
  let kemungkinanResidual = 2;
  let dampakResidual = 2;
  let statusMitigasi: StatusMitigasiRisiko = 'Dalam Mitigasi';

  if (item.status === 'Tidak mencapai target') {
    kemungkinan = 4;
    dampak = 4;
    kemungkinanResidual = 2;
    dampakResidual = 3;
    statusMitigasi = 'Belum Dimitigasi';
  } else if (
    item.status === 'mencapai target unggul' ||
    item.status === 'melampaui target unggul'
  ) {
    kemungkinan = 2;
    dampak = 3;
    kemungkinanResidual = 1;
    dampakResidual = 2;
    statusMitigasi = 'Terkendali';
  } else if (item.status === '') {
    kemungkinan = 3;
    dampak = 3;
    kemungkinanResidual = 2;
    dampakResidual = 2;
    statusMitigasi = 'Belum Dimitigasi';
  }

  const aspectSnippet = item.aspek.trim().slice(0, 260);
  const titleSnippet = item.indikatorJudul.trim().slice(0, 180);
  const pernyataanRisiko = `Risiko ketidaktercapaian target siklus/unggul pada indikator ${item.code} (${titleSnippet}): ${aspectSnippet}`;
  const penyebabRisiko = item.realisasi?.trim()
    ? `Kondisi berjalan: ${item.realisasi.trim().slice(0, 320)}`
    : `Belum optimalnya dokumentasi bukti, keterlaksanaan prosedur, dan pemantauan berkala pada aspek ${item.code}.`;
  const dampakRisiko = `Capaian target "${targetRef.slice(0, 140)}" berpotensi tertunda dan menurunkan penilaian mutu ${item.groupName}.`;
  const pengendalianEksisting = item.sumberData?.trim()
    ? `Monev berkala unit kerja dan verifikasi bukti pada ${item.sumberData.trim().slice(0, 200)}.`
    : 'Monev berkala unit kerja dan verifikasi eviden AMI.';
  const rencanaMitigasi = item.catatanRtl?.trim()
    ? item.catatanRtl.trim().slice(0, 500)
    : `Melaksanakan rencana tindak lanjut (RTL), kelengkapan bukti Drive, dan pengendalian risiko untuk indikator ${item.code}.`;

  return clampRiskItem({
    id: toCycleRiskDocId(item.instrumentId, kodeRisiko, safeCycle),
    orgId: ORG_ID,
    instrumentId: item.instrumentId,
    cycleId: safeCycle,
    kodeRisiko,
    indikatorTerkait: item.code,
    kategoriRisiko: inferred.kategoriRisiko,
    sptTerdampak: inferred.sptTerdampak,
    unitKerja: inferred.unitKerja,
    riskOwner: inferred.riskOwner,
    pernyataanRisiko,
    penyebabRisiko,
    dampakRisiko,
    pengendalianEksisting,
    kemungkinan,
    dampak,
    rencanaMitigasi,
    kemungkinanResidual,
    dampakResidual,
    pic: inferPjForAuditItem({
      code: kodeRisiko,
      groupId: item.groupId,
      indikatorJudul: item.indikatorJudul,
      aspek: item.aspek,
      pic: item.pic?.trim() || inferred.riskOwner,
    }),
    targetWaktu: item.targetWaktu?.trim() || '2027-02-28',
    statusMitigasi,
    isCustom: false,
    sortOrder: sortOrder ?? item.sortOrder ?? 1,
    updatedBy: uid,
  });
}

export function enrichRiskItemDefaults(item: RiskItem): RiskItem {
  const seed = SEED_LOOKUP.get(item.kodeRisiko);
  const inferredCategory =
    item.kategoriRisiko?.trim() ||
    seed?.kategoriRisiko ||
    (item.unitKerja.includes('Keuangan')
      ? '5. Risiko Keuangan & Tata Kelola'
      : item.unitKerja.includes('LPPM')
        ? '4. Risiko Penelitian & PkM'
        : item.unitKerja.includes('Kepesantrenan')
          ? "8. Risiko Kepesantrenan & Ma'had"
          : item.unitKerja.includes('Kemahasiswaan')
            ? '3. Risiko Kemahasiswaan & Lulusan'
            : item.unitKerja.includes('LPM')
              ? '7. Risiko Kepatuhan & Akreditasi'
              : '1. Risiko Akademik');

  const inferredSpt =
    item.sptTerdampak?.trim() ||
    seed?.sptTerdampak ||
    'Standar Tata Pamong & Penjaminan Mutu';

  const inferredControl =
    item.pengendalianEksisting?.trim() ||
    seed?.pengendalianEksisting ||
    'Monev berkala unit kerja dan tindak lanjut hasil AMI.';

  return {
    ...item,
    kategoriRisiko: inferredCategory,
    sptTerdampak: inferredSpt,
    pengendalianEksisting: inferredControl,
  };
}

export function getDefaultRisksForInstrument(
  instrumentId: InstrumentId,
  uid: string,
  cycleId: string = DEFAULT_CYCLE_ID
): Omit<RiskItem, 'updatedAt'>[] {
  const safeCycle = (cycleId || DEFAULT_CYCLE_ID)
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .slice(0, 64);

  const seedList =
    instrumentId === 'IAPT'
      ? IAPT_RISK_SEEDS
      : instrumentId === 'IAPTS'
        ? IAPTS_RISK_SEEDS
        : LAMDIK_PBA_RISK_SEEDS;

  return seedList.map((raw, index) =>
    clampRiskItem({
      id: toCycleRiskDocId(instrumentId, raw.kodeRisiko, safeCycle),
      orgId: ORG_ID,
      instrumentId,
      cycleId: safeCycle,
      kodeRisiko: raw.kodeRisiko,
      indikatorTerkait: raw.indikatorTerkait,
      kategoriRisiko: raw.kategoriRisiko,
      sptTerdampak: raw.sptTerdampak,
      unitKerja: raw.unitKerja,
      riskOwner: raw.riskOwner,
      pernyataanRisiko: raw.pernyataanRisiko,
      penyebabRisiko: raw.penyebabRisiko,
      dampakRisiko: raw.dampakRisiko,
      pengendalianEksisting: raw.pengendalianEksisting,
      kemungkinan: raw.kemungkinan,
      dampak: raw.dampak,
      rencanaMitigasi: raw.rencanaMitigasi,
      kemungkinanResidual: raw.kemungkinanResidual,
      dampakResidual: raw.dampakResidual,
      pic: inferPjForAuditItem({
        code: raw.kodeRisiko,
        groupId: raw.unitKerja,
        indikatorJudul: raw.pernyataanRisiko,
        aspek: raw.rencanaMitigasi,
        pic: raw.pic,
      }),
      targetWaktu: raw.targetWaktu,
      statusMitigasi: raw.statusMitigasi,
      isCustom: false,
      sortOrder: index + 1,
      updatedBy: uid,
    })
  );
}
