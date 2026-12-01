import {
  INSTRUMENT_CONFIGS,
  KEPUTUSAN_RTM_META,
  getEffectivePersentaseTargetAkhir,
  resolveEffectivePj,
} from '../data/instruments';
import {
  RISK_DOCUMENT_IDENTITY,
  getRiskScoreMeta,
} from '../data/riskManagement';
import { resolveCsvEvidenceUrl } from './evidenceUpload';
import { AuditItem, AuditSession, InstrumentConfig, RiskItem } from '../types';

function downloadCsvFile(
  filename: string,
  headers: string[],
  rows: Array<Array<string | number>>
): void {
  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) =>
        row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')
      )
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function todayStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

function getPencapaianLabel(it: AuditItem): string {
  if (it.pencapaianTargetAkhir === 'TERCAPAI') return 'Tercapai Target Akhir';
  if (it.pencapaianTargetAkhir === 'BELUM') return 'Belum Mencapai Target Akhir';
  return 'Belum Ditentukan';
}

function getKeputusanLabel(it: AuditItem): string {
  return it.keputusanRtm
    ? KEPUTUSAN_RTM_META[it.keputusanRtm].label
    : 'Belum Ditentukan';
}

export function exportInstrumenCsv(
  config: InstrumentConfig,
  items: AuditItem[]
): void {
  const headers = [
    'Kode Instrumen',
    'Instrumen',
    'Kode Butir',
    'Klaster / Kriteria',
    'Penanggung Jawab (PJ)',
    'No Indikator/Butir',
    'Judul Indikator/Butir',
    'Aspek Penilaian',
    'Rujukan DKPS / Sumber Data',
    'Sasaran Mutu',
    'Target Terakreditasi (Min)',
    'Target Akhir (Unggul)',
    'Realisasi / Hasil Audit',
    'Berkas Eviden (URL Unduh)',
    'Status Capaian',
    'Catatan & RTL',
  ];

  const rows = items.map((it) => [
    config.codeLabel,
    config.shortLabel,
    it.code,
    it.groupName,
    resolveEffectivePj(it),
    it.indikatorNo,
    it.indikatorJudul,
    it.aspek,
    it.sumberData,
    it.sasaran,
    it.targetTerakreditasi,
    it.targetUnggul,
    it.realisasi,
    resolveCsvEvidenceUrl(it.evidenceLink),
    it.status || 'Belum Diisi',
    it.catatanRtl,
  ]);

  downloadCsvFile(
    `AMI_BankData_Instrumen_${config.id}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export function exportSiklusCsv(
  config: InstrumentConfig,
  session: AuditSession,
  cycleItems: AuditItem[],
  cycleId: string
): void {
  const headers = [
    'Kode Instrumen',
    'Instrumen',
    'Siklus Audit',
    'Tanggal Audit',
    'Tahap Dokumen',
    'Status Lingkup Audit',
    'Kode Butir',
    'Klaster / Kriteria',
    'Penanggung Jawab (PJ)',
    'Judul Indikator/Butir',
    'Aspek Penilaian',
    'Target Akhir (Unggul)',
    'Target Siklus Ini (Bertahap)',
    'Status Capaian Saat Ini',
  ];

  const rows = cycleItems.map((it) => [
    config.codeLabel,
    config.shortLabel,
    session.tahunAkademik,
    session.tanggalAudit,
    session.statusDokumen,
    it.isAudited !== false ? 'Diaudit Siklus Ini' : 'Tidak Diaudit Siklus Ini',
    it.code,
    it.groupName,
    resolveEffectivePj(it),
    it.indikatorJudul,
    it.aspek,
    it.targetUnggul,
    it.targetSiklus || '',
    it.status || 'Belum Diisi',
  ]);

  downloadCsvFile(
    `AMI_Siklus_${config.id}_${cycleId}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export function exportAuditCsv(
  config: InstrumentConfig,
  session: AuditSession,
  auditItems: AuditItem[],
  cycleId: string
): void {
  const headers = [
    'Kode Instrumen',
    'Instrumen',
    'Siklus Audit',
    'Tanggal Audit',
    'Ketua Auditor',
    'Auditee',
    'Kode Butir',
    'Klaster / Kriteria',
    'Penanggung Jawab (PJ)',
    'Judul Indikator/Butir',
    'Aspek Penilaian',
    'Rujukan DKPS / Sumber Data',
    'Target Siklus Ini (Bertahap)',
    'Target Terakreditasi (Min)',
    'Target Akhir (Unggul)',
    'Realisasi Audit',
    'Berkas Eviden (URL Unduh)',
    'Status Capaian Audit',
    'Catatan Temuan & RTL',
  ];

  const rows = auditItems.map((it) => [
    config.codeLabel,
    config.shortLabel,
    session.tahunAkademik,
    session.tanggalAudit,
    session.ketuaAuditor,
    session.kaprodiAuditee,
    it.code,
    it.groupName,
    resolveEffectivePj(it),
    it.indikatorJudul,
    it.aspek,
    it.sumberData,
    it.targetSiklus || '',
    it.targetTerakreditasi,
    it.targetUnggul,
    it.realisasi,
    resolveCsvEvidenceUrl(it.evidenceLink),
    it.status || 'Belum Diisi',
    it.catatanRtl,
  ]);

  downloadCsvFile(
    `AMI_Audit_${config.id}_${cycleId || 'aktif'}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export function exportRtmCsv(
  config: InstrumentConfig,
  session: AuditSession,
  items: AuditItem[],
  cycleId: string
): void {
  const headers = [
    'Kode Instrumen',
    'Instrumen',
    'Siklus Audit',
    'Kode Butir',
    'Klaster / Kriteria',
    'Aspek Penilaian',
    'Target Siklus Ini (Bertahap)',
    'Target Akhir (Unggul)',
    'Realisasi Lapangan',
    'Status Ketercapaian Siklus',
    'Persentase Target Akhir (%)',
    'Penetapan Target Akhir (RTM)',
    'Keputusan Langkah Lanjut (RTM)',
    'RTL / Strategi Peningkatan & Akar Masalah',
    'Penanggung Jawab (PJ)',
    'Target Waktu',
    'Status RTL',
  ];

  const rows = items.map((it) => {
    const { value: pct } = getEffectivePersentaseTargetAkhir(it);
    return [
      config.codeLabel,
      config.shortLabel,
      session.tahunAkademik,
      it.code,
      it.groupName,
      it.aspek,
      it.targetSiklus || '',
      it.targetUnggul,
      it.realisasi,
      it.status || 'Belum Diisi',
      `${pct}%`,
      getPencapaianLabel(it),
      getKeputusanLabel(it),
      it.catatanRtl,
      resolveEffectivePj(it),
      it.targetWaktu,
      it.statusRtl,
    ];
  });

  downloadCsvFile(
    `AMI_RTM_${config.id}_${cycleId}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export function exportAtlCsv(
  config: InstrumentConfig,
  session: AuditSession,
  atlItems: AuditItem[],
  cycleId: string
): void {
  const headers = [
    'Kode Instrumen',
    'Instrumen',
    'Siklus Audit',
    'Kode Butir',
    'Klaster / Kriteria',
    'Aspek / Temuan',
    'Target Siklus Ini (Bertahap)',
    'Target Akhir (Unggul)',
    'Realisasi Saat Ini',
    'Persentase Target Akhir (%)',
    'Status Capaian Siklus',
    'Keputusan RTM',
    'Akar Masalah & Rencana Tindak Lanjut (RTL)',
    'Penanggung Jawab (PJ)',
    'Target Waktu',
    'Status Pengendalian (ATL)',
    'Berkas Eviden Perbaikan (URL Unduh)',
  ];

  const rows = atlItems.map((it) => {
    const { value: pct } = getEffectivePersentaseTargetAkhir(it);
    return [
      config.codeLabel,
      config.shortLabel,
      session.tahunAkademik,
      it.code,
      it.groupName,
      it.aspek,
      it.targetSiklus || '',
      it.targetUnggul,
      it.realisasi,
      `${pct}%`,
      it.status || 'Belum Diisi',
      getKeputusanLabel(it),
      it.catatanRtl,
      resolveEffectivePj(it),
      it.targetWaktu,
      it.statusRtl,
      resolveCsvEvidenceUrl(it.evidenceLink),
    ];
  });

  downloadCsvFile(
    `AMI_Pengendalian_RTL_ATL_${config.id}_${cycleId}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export function exportPeningkatanMutuCsv(
  config: InstrumentConfig,
  session: AuditSession,
  improvementItems: AuditItem[],
  cycleId: string
): void {
  const headers = [
    'Kode Instrumen',
    'Instrumen',
    'Siklus Audit',
    'Kode Butir',
    'Klaster / Kriteria',
    'Aspek Penilaian',
    'Target Akhir (Unggul)',
    'Target Peningkatan / Siklus Berikutnya',
    'Realisasi Capaian',
    'Persentase Target Akhir (%)',
    'Keputusan Peningkatan Mutu',
    'Strategi Pemeliharaan / Peningkatan Standar',
    'Penanggung Jawab (PJ)',
    'Target Waktu',
    'Status Pelaksanaan',
    'Berkas Eviden (URL Unduh)',
  ];

  const rows = improvementItems.map((it) => {
    const { value: pct } = getEffectivePersentaseTargetAkhir(it);
    return [
      config.codeLabel,
      config.shortLabel,
      session.tahunAkademik,
      it.code,
      it.groupName,
      it.aspek,
      it.targetUnggul,
      it.targetSiklus || '',
      it.realisasi,
      `${pct}%`,
      getKeputusanLabel(it),
      it.catatanRtl,
      resolveEffectivePj(it),
      it.targetWaktu,
      it.statusRtl,
      resolveCsvEvidenceUrl(it.evidenceLink),
    ];
  });

  downloadCsvFile(
    `AMI_Peningkatan_Mutu_${config.id}_${cycleId}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export interface TargetAkhirDatasetEntry {
  config: InstrumentConfig;
  session: AuditSession;
  items: AuditItem[];
  riskItems?: RiskItem[];
}

export function exportManajemenRisikoCsv(
  config: InstrumentConfig,
  session: AuditSession,
  riskItems: RiskItem[],
  cycleId: string
): void {
  const headers = [
    'Nomor Dokumen MR',
    'Dokumen Induk',
    'Acuan Operasional',
    'Kode Instrumen',
    'Instrumen',
    'Siklus Audit',
    'Kode Risiko',
    'Indikator AMI Terkait',
    'Kategori Risiko',
    'SPT Terdampak',
    'Unit Kerja',
    'Risk Owner',
    'Uraian / Pernyataan Risiko',
    'Sumber / Akar Penyebab',
    'Dampak Risiko',
    'D (Dampak Inheren 1-5)',
    'K (Kemungkinan Inheren 1-5)',
    'Skor Risiko (D x K)',
    'Level Risiko Inheren',
    'Proses / Prosedur / Pengendalian Berjalan',
    'Rencana Mitigasi & Tindak Lanjut',
    'D Residual (1-5)',
    'K Residual (1-5)',
    'Skor Residual (D x K)',
    'Level Risiko Residual',
    'PIC Pelaksana',
    'Target Waktu',
    'Status Mitigasi',
  ];

  const rows = riskItems.map((r) => {
    const inh = getRiskScoreMeta(r.kemungkinan, r.dampak);
    const res = getRiskScoreMeta(r.kemungkinanResidual, r.dampakResidual);
    return [
      RISK_DOCUMENT_IDENTITY.nomorDokumen,
      RISK_DOCUMENT_IDENTITY.dokumenInduk,
      RISK_DOCUMENT_IDENTITY.acuanOperasional,
      config.codeLabel,
      config.shortLabel,
      session.tahunAkademik,
      r.kodeRisiko,
      r.indikatorTerkait || 'Umum / Renop',
      r.kategoriRisiko || '1. Risiko Akademik',
      r.sptTerdampak || '',
      r.unitKerja,
      r.riskOwner,
      r.pernyataanRisiko,
      r.penyebabRisiko,
      r.dampakRisiko,
      r.dampak,
      r.kemungkinan,
      inh.score,
      `${inh.level} (${inh.rangeLabel})`,
      r.pengendalianEksisting || '',
      r.rencanaMitigasi,
      r.dampakResidual,
      r.kemungkinanResidual,
      res.score,
      `${res.level} (${res.rangeLabel})`,
      r.pic,
      r.targetWaktu,
      r.statusMitigasi,
    ];
  });

  downloadCsvFile(
    `AMI_Manajemen_Risiko_${config.id}_${cycleId}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export function exportAllRiskManagementCsv(
  entries: TargetAkhirDatasetEntry[],
  scopeSlug: string
): void {
  const headers = [
    'Nomor Dokumen MR',
    'Kode Instrumen',
    'Nama Instrumen',
    'Siklus Audit',
    'Kode Risiko',
    'Indikator AMI Terkait',
    'Kategori Risiko',
    'SPT Terdampak',
    'Unit Kerja',
    'Risk Owner',
    'Uraian / Pernyataan Risiko',
    'Sumber / Akar Penyebab',
    'Dampak Risiko',
    'D (Dampak)',
    'K (Kemungkinan)',
    'Skor Inheren (D x K)',
    'Level Risiko Inheren',
    'Proses / Prosedur / Pengendalian Berjalan',
    'Rencana Mitigasi',
    'Skor Residual (D x K)',
    'Level Risiko Residual',
    'PIC Pelaksana',
    'Target Waktu',
    'Status Mitigasi',
  ];

  const rows: Array<Array<string | number>> = [];
  for (const entry of entries) {
    for (const r of entry.riskItems || []) {
      const inh = getRiskScoreMeta(r.kemungkinan, r.dampak);
      const res = getRiskScoreMeta(r.kemungkinanResidual, r.dampakResidual);
      rows.push([
        RISK_DOCUMENT_IDENTITY.nomorDokumen,
        entry.config.codeLabel,
        entry.config.shortLabel,
        entry.session.tahunAkademik,
        r.kodeRisiko,
        r.indikatorTerkait || 'Umum / Renop',
        r.kategoriRisiko || '1. Risiko Akademik',
        r.sptTerdampak || '',
        r.unitKerja,
        r.riskOwner,
        r.pernyataanRisiko,
        r.penyebabRisiko,
        r.dampakRisiko,
        r.dampak,
        r.kemungkinan,
        inh.score,
        `${inh.level} (${inh.rangeLabel})`,
        r.pengendalianEksisting || '',
        r.rencanaMitigasi,
        res.score,
        `${res.level} (${res.rangeLabel})`,
        r.pic,
        r.targetWaktu,
        r.statusMitigasi,
      ]);
    }
  }

  downloadCsvFile(
    `AMI_Register_Risiko_Terpadu_${scopeSlug}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export function exportTargetAkhirCompleteCsv(
  entries: TargetAkhirDatasetEntry[],
  scopeSlug: string
): void {
  const headers = [
    'Kode Instrumen',
    'Nama Instrumen',
    'Unit Terperiksa',
    'Siklus Audit',
    'Tanggal Audit',
    'Kode Butir',
    'Klaster / Kriteria',
    'No Indikator/Butir',
    'Judul Indikator/Butir',
    'Aspek Penilaian',
    'Target Terakreditasi (Min)',
    'Target Akhir (Unggul)',
    'Target Siklus Ini (Bertahap)',
    'Realisasi / Hasil Audit',
    'Status Capaian Siklus',
    'Persentase Ketercapaian Target Akhir (%)',
    'Sumber Persentase',
    'Penetapan Target Akhir (RTM)',
    'Keputusan Langkah Lanjut (RTM)',
    'Akar Masalah / RTL / Strategi Peningkatan',
    'Penanggung Jawab (PJ)',
    'Target Waktu',
    'Status RTL / ATL',
    'Berkas Eviden (URL Unduh)',
  ];

  const rows: Array<Array<string | number>> = [];
  for (const entry of entries) {
    for (const it of entry.items) {
      const { value: pct, isManual } = getEffectivePersentaseTargetAkhir(it);
      rows.push([
        entry.config.codeLabel,
        entry.config.shortLabel,
        entry.config.unitName,
        entry.session.tahunAkademik,
        entry.session.tanggalAudit,
        it.code,
        it.groupName,
        it.indikatorNo,
        it.indikatorJudul,
        it.aspek,
        it.targetTerakreditasi,
        it.targetUnggul,
        it.targetSiklus || '',
        it.realisasi,
        it.status || 'Belum Diisi',
        `${pct}%`,
        isManual ? 'Input Manual' : 'Estimasi Status',
        getPencapaianLabel(it),
        getKeputusanLabel(it),
        it.catatanRtl,
        resolveEffectivePj(it),
        it.targetWaktu,
        it.statusRtl,
        resolveCsvEvidenceUrl(it.evidenceLink),
      ]);
    }
  }

  downloadCsvFile(
    `AMI_TargetAkhir_Lengkap_${scopeSlug}_${todayStamp()}.csv`,
    headers,
    rows
  );
}

export function exportTargetAkhirGroupSummaryCsv(
  entries: TargetAkhirDatasetEntry[],
  scopeSlug: string
): void {
  const headers = [
    'Kode Instrumen',
    'Instrumen',
    'Siklus Audit',
    'Klaster / Kriteria',
    'Jumlah Indikator',
    'Rata-rata Ketercapaian Target Akhir (%)',
    'Mencapai 100% Target Akhir',
    'RTM: Dipertahankan',
    'RTM: Ditingkatkan',
    'RTM: Temuan Tindak Lanjut Pemenuhan',
    'RTM: Belum Diputuskan',
  ];

  const rows: Array<Array<string | number>> = [];
  for (const entry of entries) {
    const cfg = INSTRUMENT_CONFIGS[entry.config.id];
    for (const grp of cfg.groups) {
      const subset = entry.items.filter((it) => it.groupId === grp.id);
      if (subset.length === 0) continue;

      let pctSum = 0;
      let fullCount = 0;
      let dipertahankan = 0;
      let ditingkatkan = 0;
      let pemenuhan = 0;
      let undecided = 0;

      for (const it of subset) {
        const { value: pct } = getEffectivePersentaseTargetAkhir(it);
        pctSum += pct;
        if (pct >= 100) fullCount += 1;

        if (it.pencapaianTargetAkhir === 'TERCAPAI') {
          if (it.keputusanRtm === 'DITINGKATKAN') {
            ditingkatkan += 1;
          } else {
            dipertahankan += 1;
          }
        } else if (it.pencapaianTargetAkhir === 'BELUM') {
          pemenuhan += 1;
        } else {
          undecided += 1;
        }
      }

      rows.push([
        cfg.codeLabel,
        cfg.shortLabel,
        entry.session.tahunAkademik,
        `${grp.code}: ${grp.name}`,
        subset.length,
        `${Math.round(pctSum / subset.length)}%`,
        fullCount,
        dipertahankan,
        ditingkatkan,
        pemenuhan,
        undecided,
      ]);
    }
  }

  downloadCsvFile(
    `AMI_Rekap_Klaster_TargetAkhir_${scopeSlug}_${todayStamp()}.csv`,
    headers,
    rows
  );
}
