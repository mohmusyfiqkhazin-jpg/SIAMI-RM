import * as XLSX from 'xlsx';
import {
  PJ_OPTIONS,
  SASARAN_OPTIONS,
  clampAuditItem,
  inferPjForAuditItem,
} from '../data/instruments';
import { CustomIndicatorDraft } from '../components/Modals';
import { AuditItem, InstrumentConfig, SasaranMutu } from '../types';

export interface ParsedExcelIndicatorRow {
  rowNumber: number;
  valid: boolean;
  errors: string[];
  draft: CustomIndicatorDraft;
}

export interface ExcelImportParseResult {
  sheetName: string;
  totalRows: number;
  validRows: ParsedExcelIndicatorRow[];
  invalidRows: ParsedExcelIndicatorRow[];
  allRows: ParsedExcelIndicatorRow[];
}

function normalizeHeaderKey(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/[\r\n]+/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function resolveGroupId(
  rawValue: string,
  config: InstrumentConfig
): { groupId: string; warning?: string } {
  const cleaned = rawValue.trim();
  if (!cleaned) {
    return {
      groupId: config.groups[0]?.id || '',
    };
  }
  const lower = cleaned.toLowerCase();

  // Exact match on id, code, or name
  const exact = config.groups.find(
    (g) =>
      g.id.toLowerCase() === lower ||
      g.code.toLowerCase() === lower ||
      g.name.toLowerCase() === lower ||
      `${g.code}: ${g.name}`.toLowerCase() === lower
  );
  if (exact) return { groupId: exact.id };

  // Prefix / substring match (e.g., "K6: Pendidikan...", "Kriteria 6", "1. Budaya Mutu")
  const partial = config.groups.find(
    (g) =>
      lower.includes(g.id.toLowerCase()) ||
      lower.includes(g.code.toLowerCase()) ||
      lower.includes(g.name.toLowerCase()) ||
      g.name.toLowerCase().includes(lower)
  );
  if (partial) return { groupId: partial.id };

  return {
    groupId: config.groups[0]?.id || '',
    warning: `Klaster/Kriteria "${cleaned}" tidak dikenali untuk ${config.shortLabel}.`,
  };
}

function resolveSasaran(
  rawValue: string,
  config: InstrumentConfig
): SasaranMutu {
  if (!config.hasSasaranFilter) return 'Umum';
  const cleaned = rawValue.trim().toLowerCase();
  if (!cleaned) return 'Proses';
  const matched = SASARAN_OPTIONS.find(
    (opt) =>
      opt.toLowerCase() === cleaned ||
      opt.toLowerCase().includes(cleaned) ||
      cleaned.includes(opt.toLowerCase().split('/')[0])
  );
  return matched || 'Proses';
}

function resolvePjFromCell(
  rawValue: string,
  context: {
    code: string;
    groupId: string;
    indikatorJudul: string;
    aspek: string;
  }
): string {
  const cleaned = rawValue.trim();
  if (!cleaned) {
    return inferPjForAuditItem(context);
  }
  const lower = cleaned.toLowerCase();
  const exact = PJ_OPTIONS.find((pj) => pj.toLowerCase() === lower);
  if (exact) return exact;

  if (/adiministrasi|administrasi|tata usaha|pddikti|siakad/.test(lower)) {
    return 'Administrasi';
  }
  if (/umum|keuangan|sarpras|sdm/.test(lower)) {
    return 'Bagian Umum (Keuangan, Sarpras & SDM)';
  }
  if (/kemahasiswaan|mahasiswa|alumni/.test(lower)) {
    return 'Bagian Kemahasiswaan';
  }
  if (/akademik|prodi|kurikulum|pembelajaran/.test(lower)) {
    return 'Bagian Akademik';
  }
  if (/pesantren|kepesantrenan|ma'?had/.test(lower)) {
    return 'Kepesantrenan';
  }
  if (/\blppm\b|penelitian|pengabdian|\bpkm\b/.test(lower)) {
    return 'LPPM';
  }
  if (/\blpm\b|mutu/.test(lower)) {
    return 'LPM';
  }
  if (/\bketua\b|pimpinan/.test(lower)) {
    return 'Ketua';
  }
  return inferPjForAuditItem({ ...context, pic: cleaned });
}

type ColumnRole =
  | 'code'
  | 'group'
  | 'judul'
  | 'aspek'
  | 'sumberData'
  | 'sasaran'
  | 'pic'
  | 'targetMin'
  | 'targetUnggul';

function mapHeaderToRole(header: string): ColumnRole | null {
  const key = normalizeHeaderKey(header);
  if (!key) return null;

  if (
    key === 'kode' ||
    key === 'kode butir' ||
    key === 'kode indikator' ||
    key === 'kode sub indikator' ||
    key === 'code' ||
    key === 'id'
  ) {
    return 'code';
  }
  if (
    key.includes('klaster') ||
    key.includes('kriteria') ||
    key === 'group' ||
    key === 'kelompok'
  ) {
    return 'group';
  }
  if (
    key.includes('judul indikator') ||
    key.includes('judul butir') ||
    key === 'judul' ||
    key === 'indikator'
  ) {
    return 'judul';
  }
  if (
    key.includes('aspek') ||
    key.includes('deskriptor') ||
    key.includes('pernyataan standar') ||
    key.includes('uraian')
  ) {
    return 'aspek';
  }
  if (
    key.includes('sumber data') ||
    key.includes('rujukan') ||
    key.includes('dkps') ||
    key === 'eviden' ||
    key === 'dokumen'
  ) {
    return 'sumberData';
  }
  if (key.includes('sasaran')) {
    return 'sasaran';
  }
  if (
    key === 'pj' ||
    key.includes('penanggung jawab') ||
    key === 'pic' ||
    key === 'unit pj'
  ) {
    return 'pic';
  }
  if (
    key.includes('terakreditasi') ||
    key.includes('target min') ||
    key.includes('minimal')
  ) {
    return 'targetMin';
  }
  if (
    key.includes('unggul') ||
    key.includes('target akhir')
  ) {
    return 'targetUnggul';
  }
  return null;
}

export async function parseIndicatorExcelFile(
  file: File,
  config: InstrumentConfig,
  existingCodes: string[]
): Promise<ExcelImportParseResult> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('File Excel tidak memiliki sheet yang dapat dibaca.');
  }

  const preferredSheet =
    workbook.SheetNames.find((name) =>
      name.toLowerCase().includes('template')
    ) || workbook.SheetNames[0];
  const worksheet = workbook.Sheets[preferredSheet];

  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (matrix.length < 2) {
    throw new Error(
      'File Excel harus berisi baris header dan minimal 1 baris data indikator.'
    );
  }

  const rawHeaders = (matrix[0] || []).map((cell) => String(cell ?? '').trim());
  const roleByIndex = new Map<number, ColumnRole>();
  rawHeaders.forEach((hdr, idx) => {
    const role = mapHeaderToRole(hdr);
    if (role && !Array.from(roleByIndex.values()).includes(role)) {
      roleByIndex.set(idx, role);
    }
  });

  const existingSet = new Set(existingCodes.map((c) => c.trim().toLowerCase()));
  const seenInFile = new Set<string>();
  const allRows: ParsedExcelIndicatorRow[] = [];

  for (let r = 1; r < matrix.length; r++) {
    const rowArr = matrix[r] || [];
    const nonEmpty = rowArr.some((cell) => String(cell ?? '').trim() !== '');
    if (!nonEmpty) continue;

    const getCell = (role: ColumnRole): string => {
      for (const [colIdx, mappedRole] of roleByIndex.entries()) {
        if (mappedRole === role) {
          return String(rowArr[colIdx] ?? '').trim();
        }
      }
      return '';
    };

    // Fallback positional mapping if user uploaded headerless or unmapped headers
    const rawCode =
      roleByIndex.size > 0 ? getCell('code') : String(rowArr[0] ?? '').trim();
    const rawGroup =
      roleByIndex.size > 0 ? getCell('group') : String(rowArr[1] ?? '').trim();
    const rawJudul =
      roleByIndex.size > 0 ? getCell('judul') : String(rowArr[2] ?? '').trim();
    const rawAspek =
      roleByIndex.size > 0 ? getCell('aspek') : String(rowArr[3] ?? '').trim();
    const rawSumber =
      roleByIndex.size > 0
        ? getCell('sumberData')
        : String(rowArr[4] ?? '').trim();
    const rawSasaran =
      roleByIndex.size > 0
        ? getCell('sasaran')
        : String(rowArr[5] ?? '').trim();
    const rawPj =
      roleByIndex.size > 0 ? getCell('pic') : String(rowArr[6] ?? '').trim();
    const rawTargetMin =
      roleByIndex.size > 0
        ? getCell('targetMin')
        : String(rowArr[7] ?? '').trim();
    const rawTargetUnggul =
      roleByIndex.size > 0
        ? getCell('targetUnggul')
        : String(rowArr[8] ?? '').trim();

    const errors: string[] = [];
    const code = rawCode.replace(/\s+/g, '-');

    if (!rawCode) {
      errors.push('Kode Butir wajib diisi.');
    } else if (code.length > 64) {
      errors.push('Kode Butir maksimal 64 karakter.');
    } else if (!/^[a-zA-Z0-9._-]+$/.test(code)) {
      errors.push(
        'Kode Butir hanya boleh mengandung huruf, angka, titik (.), garis bawah (_), atau tanda hubung (-).'
      );
    } else if (existingSet.has(code.toLowerCase())) {
      errors.push(`Kode "${code}" sudah terdaftar pada Bank Data instrumen ini.`);
    } else if (seenInFile.has(code.toLowerCase())) {
      errors.push(`Kode "${code}" duplikat di dalam file Excel.`);
    }

    if (code) {
      seenInFile.add(code.toLowerCase());
    }

    if (!rawAspek) {
      errors.push('Aspek Penilaian wajib diisi.');
    }

    const groupMatch = resolveGroupId(rawGroup, config);
    if (groupMatch.warning) {
      errors.push(groupMatch.warning);
    }

    const aspekClamped = rawAspek.slice(0, 2000);
    const judulFinal = (rawJudul || aspekClamped.slice(0, 120)).slice(0, 500);
    const sasaranFinal = resolveSasaran(rawSasaran, config);
    const picFinal = resolvePjFromCell(rawPj, {
      code,
      groupId: groupMatch.groupId,
      indikatorJudul: judulFinal,
      aspek: aspekClamped,
    });

    // Validate full payload compatibility with Firestore rules via clampAuditItem
    const clampedCheck: AuditItem = clampAuditItem({
      id: 'preview',
      orgId: 'STAIIS',
      instrumentId: config.id,
      code: code || 'TEMP',
      groupId: groupMatch.groupId || config.groups[0]?.id || 'G1',
      groupName: groupMatch.groupId,
      indikatorNo: 1,
      indikatorJudul: judulFinal,
      aspek: aspekClamped || 'Aspek',
      sumberData: rawSumber || 'Dokumen terkait unit / prodi',
      sasaran: sasaranFinal,
      targetTerakreditasi:
        rawTargetMin || 'Memenuhi standar minimal akreditasi',
      targetUnggul:
        rawTargetUnggul || 'Melampaui standar minimal menuju unggul',
      targetSiklus: '',
      status: '',
      realisasi: '',
      evidenceLink: '',
      catatanRtl: '',
      pic: picFinal,
      targetWaktu: '2027-03-01',
      statusRtl: 'Belum Mulai',
      isCustom: true,
      sortOrder: 1,
      updatedBy: 'preview',
      updatedAt: null,
    });

    const draft: CustomIndicatorDraft = {
      groupId: clampedCheck.groupId,
      code: code,
      indikatorJudul: clampedCheck.indikatorJudul,
      aspek: aspekClamped,
      sumberData: clampedCheck.sumberData,
      sasaran: clampedCheck.sasaran,
      pic: clampedCheck.pic,
      targetTerakreditasi: clampedCheck.targetTerakreditasi,
      targetUnggul: clampedCheck.targetUnggul,
      targetSiklus: '',
    };

    allRows.push({
      rowNumber: r + 1,
      valid: errors.length === 0,
      errors,
      draft,
    });
  }

  if (allRows.length === 0) {
    throw new Error('Tidak ditemukan baris data indikator yang terisi di file Excel.');
  }

  return {
    sheetName: preferredSheet,
    totalRows: allRows.length,
    validRows: allRows.filter((row) => row.valid),
    invalidRows: allRows.filter((row) => !row.valid),
    allRows,
  };
}

export function downloadIndicatorExcelTemplate(config: InstrumentConfig): void {
  const firstGroup = config.groups[0];
  const secondGroup = config.groups[1] || firstGroup;

  const sampleCode1 =
    config.id === 'LAMDIK_PBA'
      ? 'K1.CUSTOM-1'
      : `${config.id}-CUSTOM-01`;
  const sampleCode2 =
    config.id === 'LAMDIK_PBA'
      ? 'K2.CUSTOM-2'
      : `${config.id}-CUSTOM-02`;

  const headers = [
    'Kode Butir',
    'Klaster / Kriteria',
    'Judul Indikator',
    'Aspek Penilaian',
    'Sumber Data / Rujukan DKPS',
    'Sasaran Mutu',
    'Penanggung Jawab (PJ)',
    'Target Terakreditasi (Min)',
    'Target Akhir (Unggul)',
  ];

  const sampleRows = [
    [
      sampleCode1,
      firstGroup ? firstGroup.id : '',
      'Contoh Judul Indikator Tambahan 1',
      'Ketersediaan dokumen evaluasi berkala dan tindak lanjut mutu unit pada instrumen ini.',
      'SK Pimpinan, Laporan Monev, dan Notulensi RTM',
      config.hasSasaranFilter ? 'Proses' : 'Umum',
      'LPM',
      'Tersedia dokumen dan terlaksana minimal 1 kali per tahun',
      'Terlaksana konsisten setiap semester disertai bukti perbaikan berkelanjutan',
    ],
    [
      sampleCode2,
      secondGroup ? secondGroup.id : '',
      'Contoh Judul Indikator Tambahan 2',
      'Ketercapaian layanan akademik dan kepesantrenan berbasis data terintegrasi.',
      'Dashboard SIAKAD, Rekap Layanan Akademik, Laporan Tahunan',
      config.hasSasaranFilter ? 'Luaran/Capaian' : 'Umum',
      'Bagian Akademik',
      'Minimal 80% layanan terpenuhi sesuai SOP',
      'Minimal 95% layanan terpenuhi tepat waktu dengan survei kepuasan >= 3.50',
    ],
  ];

  const sheetTemplate = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  sheetTemplate['!cols'] = [
    { wch: 18 },
    { wch: 24 },
    { wch: 30 },
    { wch: 48 },
    { wch: 34 },
    { wch: 18 },
    { wch: 32 },
    { wch: 34 },
    { wch: 38 },
  ];

  const guideRows: Array<Array<string>> = [
    ['PANDUAN PENGISIAN TEMPLATE INDIKATOR', config.shortLabel],
    ['1. Kode Butir', 'Wajib diisi dan unik. Hanya huruf, angka, titik (.), garis bawah (_), atau tanda hubung (-).'],
    ['2. Aspek Penilaian', 'Wajib diisi. Uraian deskriptor/tuntutan mutu butir indikator.'],
    ['3. Klaster / Kriteria', 'Gunakan ID atau nama klaster/kriteria yang terdaftar di bawah ini.'],
    ['4. Sasaran Mutu', config.hasSasaranFilter ? 'Pilih: Masukan | Proses | Luaran/Capaian | Dampak' : 'Otomatis diisi Umum untuk instrumen ini.'],
    ['5. Penanggung Jawab (PJ)', 'Gunakan salah satu dari 8 unit PJ resmi di bawah ini (kosong = pemetaan otomatis).'],
    ['', ''],
    ['DAFTAR KLASTER / KRITERIA VALID', 'KODE / ID'],
    ...config.groups.map((g) => [`${g.code} — ${g.name}`, g.id]),
    ['', ''],
    ['DAFTAR PENANGGUNG JAWAB (PJ) RESMI', ''],
    ...PJ_OPTIONS.map((pj) => [pj, '']),
  ];

  const sheetGuide = XLSX.utils.aoa_to_sheet(guideRows);
  sheetGuide['!cols'] = [{ wch: 48 }, { wch: 52 }];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, sheetTemplate, 'Template Indikator');
  XLSX.utils.book_append_sheet(wb, sheetGuide, 'Panduan Pengisian');

  XLSX.writeFile(wb, `Template_Indikator_${config.id}.xlsx`);
}
