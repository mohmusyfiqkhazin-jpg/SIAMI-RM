import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Plus,
  ShieldAlert,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { PJ_OPTIONS, SASARAN_OPTIONS } from '../data/instruments';
import {
  IMPACT_LABELS,
  LIKELIHOOD_LABELS,
  RISK_GOVERNANCE_ROWS,
} from '../data/riskManagement';
import {
  ExcelImportParseResult,
  downloadIndicatorExcelTemplate,
  parseIndicatorExcelFile,
} from '../lib/excelImport';
import { AuditItem, InstrumentConfig, SasaranMutu, ToastMessage } from '../types';

interface ResetModalProps {
  isOpen: boolean;
  instrumentLabel: string;
  isBusy: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const ResetConfirmModal: React.FC<ResetModalProps> = ({
  isOpen,
  instrumentLabel,
  isBusy,
  onClose,
  onConfirm,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reset-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h3 id="reset-modal-title" className="text-base font-bold text-slate-900">
              Reset Data {instrumentLabel}?
            </h3>
            <p className="text-xs text-slate-600 mt-1 leading-relaxed">
              Seluruh perubahan Realisasi, Status Capaian, Berkas Eviden, dan Catatan RTL pada
              instrumen aktif akan dikembalikan ke data awal LPM STAI Imam Syafi&apos;i Cianjur.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={onConfirm}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
          >
            {isBusy ? 'Mereset...' : 'Ya, Reset Sekarang'}
          </button>
        </div>
      </div>
    </div>
  );
};

interface DeleteCycleConfirmModalProps {
  isOpen: boolean;
  mode: 'SINGLE' | 'ALL';
  instrumentLabel: string;
  cycleLabel?: string;
  cycleCount: number;
  itemsCount: number;
  risksCount: number;
  isBusy: boolean;
  onClose: () => void;
  onConfirm: (includeAllInstruments: boolean) => void;
}

export const DeleteCycleConfirmModal: React.FC<DeleteCycleConfirmModalProps> = ({
  isOpen,
  mode,
  instrumentLabel,
  cycleLabel,
  cycleCount,
  itemsCount,
  risksCount,
  isBusy,
  onClose,
  onConfirm,
}) => {
  const [includeAllInstruments, setIncludeAllInstruments] = useState(false);

  React.useEffect(() => {
    if (isOpen) {
      setIncludeAllInstruments(false);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-cycle-modal-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
            <Trash2 className="w-5 h-5" />
          </div>
          <div className="space-y-1.5">
            <h3 id="delete-cycle-modal-title" className="text-base font-bold text-slate-900">
              {mode === 'SINGLE'
                ? `Hapus Siklus "${cycleLabel}"?`
                : `Hapus Semua Siklus ${instrumentLabel}?`}
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {mode === 'SINGLE'
                ? `Tindakan ini akan menghapus data siklus "${cycleLabel}" pada ${instrumentLabel} dari Firestore (termasuk ${itemsCount} butir indikator dan ${risksCount} register risiko siklus tersebut).`
                : `Tindakan ini akan menghapus ${cycleCount} siklus yang ada pada ${instrumentLabel} beserta ${itemsCount} butir indikator dan ${risksCount} register risiko agar Anda dapat membuat siklus baru dari awal.`}
            </p>
          </div>
        </div>

        {mode === 'ALL' && (
          <label className="flex items-start gap-2.5 p-3 rounded-xl border border-rose-200 bg-rose-50/60 text-xs text-rose-950 cursor-pointer">
            <input
              type="checkbox"
              checked={includeAllInstruments}
              onChange={(e) => setIncludeAllInstruments(e.target.checked)}
              className="mt-0.5 rounded border-rose-300 text-rose-600 focus:ring-rose-500"
            />
            <span>
              Sekaligus hapus semua siklus pada <strong>seluruh 3 ruang audit</strong> (AMI STAI, AMI Kinerja Prodi ASH, dan AMI Kinerja Prodi PBA).
            </span>
          </label>
        )}

        <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onConfirm(mode === 'ALL' ? includeAllInstruments : false)}
            className="px-4 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
          >
            {isBusy ? 'Menghapus...' : 'Ya, Hapus Siklus'}
          </button>
        </div>
      </div>
    </div>
  );
};

export interface CustomIndicatorDraft {
  groupId: string;
  code: string;
  indikatorJudul: string;
  aspek: string;
  sumberData: string;
  sasaran: SasaranMutu;
  pic: string;
  targetTerakreditasi: string;
  targetUnggul: string;
  targetSiklus: string;
}

interface AddIndicatorModalProps {
  isOpen: boolean;
  initialMode?: 'manual' | 'excel';
  config: InstrumentConfig;
  existingCodes: string[];
  isBusy: boolean;
  onClose: () => void;
  onSubmit: (draft: CustomIndicatorDraft) => Promise<void>;
  onSubmitBulk: (drafts: CustomIndicatorDraft[]) => Promise<void>;
}

export const AddIndicatorModal: React.FC<AddIndicatorModalProps> = ({
  isOpen,
  initialMode = 'manual',
  config,
  existingCodes,
  isBusy,
  onClose,
  onSubmit,
  onSubmitBulk,
}) => {
  const [entryMode, setEntryMode] = useState<'manual' | 'excel'>(initialMode);
  const [groupId, setGroupId] = useState<string>(config.groups[0]?.id || '');
  const [code, setCode] = useState('');
  const [indikatorJudul, setIndikatorJudul] = useState('');
  const [aspek, setAspek] = useState('');
  const [sumberData, setSumberData] = useState('');
  const [sasaran, setSasaran] = useState<SasaranMutu>(
    config.hasSasaranFilter ? 'Proses' : 'Umum'
  );
  const [pic, setPic] = useState<string>('Bagian Akademik');
  const [targetTerakreditasi, setTargetTerakreditasi] = useState('');
  const [targetUnggul, setTargetUnggul] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Excel import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileName, setSelectedFileName] = useState('');
  const [isParsingExcel, setIsParsingExcel] = useState(false);
  const [excelError, setExcelError] = useState('');
  const [excelResult, setExcelResult] = useState<ExcelImportParseResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setEntryMode(initialMode);
      setErrorMsg('');
      setExcelError('');
    }
  }, [isOpen, initialMode]);

  if (!isOpen) return null;

  const activeGroupId = config.groups.some((g) => g.id === groupId)
    ? groupId
    : config.groups[0]?.id || '';

  const resetExcelState = () => {
    setSelectedFileName('');
    setExcelError('');
    setExcelResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = code.trim();
    const trimmedAspek = aspek.trim();

    if (!trimmedCode || !trimmedAspek) {
      setErrorMsg('Kode indikator/aspek dan deskripsi penilaian wajib diisi.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(trimmedCode)) {
      setErrorMsg('Kode hanya boleh mengandung huruf, angka, titik (.), garis bawah (_), atau tanda hubung (-).');
      return;
    }
    if (existingCodes.some((c) => c.toLowerCase() === trimmedCode.toLowerCase())) {
      setErrorMsg(`Kode "${trimmedCode}" sudah terdaftar pada instrumen ini.`);
      return;
    }

    setErrorMsg('');
    await onSubmit({
      groupId: activeGroupId,
      code: trimmedCode,
      indikatorJudul: indikatorJudul.trim() || trimmedAspek.slice(0, 120),
      aspek: trimmedAspek,
      sumberData: sumberData.trim() || 'Dokumen terkait unit / prodi',
      sasaran: config.hasSasaranFilter ? sasaran : 'Umum',
      pic: pic.trim() || 'Bagian Akademik',
      targetTerakreditasi: targetTerakreditasi.trim() || 'Memenuhi standar minimal akreditasi',
      targetUnggul: targetUnggul.trim() || 'Melampaui standar minimal menuju unggul',
      targetSiklus: '',
    });

    setCode('');
    setIndikatorJudul('');
    setAspek('');
    setSumberData('');
    setPic('Bagian Akademik');
    setTargetTerakreditasi('');
    setTargetUnggul('');
  };

  const handleExcelFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setSelectedFileName(file.name);
    setExcelError('');
    setExcelResult(null);
    setIsParsingExcel(true);

    try {
      const parsed = await parseIndicatorExcelFile(file, config, existingCodes);
      setExcelResult(parsed);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal membaca file Excel. Pastikan format .xlsx, .xls, atau .csv valid.';
      setExcelError(msg);
    } finally {
      setIsParsingExcel(false);
    }
  };

  const handleConfirmExcelImport = async () => {
    if (!excelResult || excelResult.validRows.length === 0) return;
    await onSubmitBulk(excelResult.validRows.map((row) => row.draft));
    resetExcelState();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-modal-title"
    >
      <div
        className={`bg-white rounded-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[92vh] overflow-y-auto ${
          entryMode === 'excel' ? 'max-w-3xl' : 'max-w-lg'
        }`}
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 id="add-modal-title" className="text-base font-bold text-slate-900">
              Tambah Indikator Bank Data
            </h3>
            <p className="text-xs text-slate-500">{config.shortLabel}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mode Switcher: Manual vs Excel */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
          <button
            type="button"
            onClick={() => setEntryMode('manual')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
              entryMode === 'manual'
                ? 'bg-white text-brand-950 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            Input Manual
          </button>
          <button
            type="button"
            onClick={() => setEntryMode('excel')}
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
              entryMode === 'excel'
                ? 'bg-white text-emerald-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-700" />
            Impor dari Excel (.xlsx)
          </button>
        </div>

        {entryMode === 'manual' ? (
          <form onSubmit={handleSave} className="space-y-4">
            {errorMsg && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
                {errorMsg}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {config.groupLabelSingular}
                  </label>
                  <select
                    value={activeGroupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
                  >
                    {config.groups.map((grp) => (
                      <option key={grp.id} value={grp.id}>
                        {config.id === 'LAMDIK_PBA'
                          ? `${grp.code}: ${grp.name}`
                          : grp.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Kode {config.itemCodePrefixLabel}
                  </label>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    placeholder={
                      config.id === 'LAMDIK_PBA'
                        ? 'Misal: K6.5'
                        : `Misal: ${config.id}-40-A`
                    }
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 font-mono focus:outline-none focus:border-brand-700"
                  />
                </div>
              </div>

              {config.hasSasaranFilter && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Judul Indikator / Butir
                    </label>
                    <input
                      type="text"
                      value={indikatorJudul}
                      onChange={(e) => setIndikatorJudul(e.target.value)}
                      placeholder="Ringkasan judul indikator..."
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      Sasaran Mutu
                    </label>
                    <select
                      value={sasaran === 'Umum' ? 'Proses' : sasaran}
                      onChange={(e) => setSasaran(e.target.value as SasaranMutu)}
                      className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
                    >
                      {SASARAN_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Aspek &amp; Deskriptor Penilaian
                </label>
                <textarea
                  rows={2}
                  value={aspek}
                  onChange={(e) => setAspek(e.target.value)}
                  placeholder="Uraian aspek penilaian..."
                  className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    {config.id === 'LAMDIK_PBA'
                      ? 'Rujukan DKPS & Eviden Wajib'
                      : 'Sumber Data / Eviden'}
                  </label>
                  <input
                    type="text"
                    value={sumberData}
                    onChange={(e) => setSumberData(e.target.value)}
                    placeholder="Misal: Tabel DKPS 15, SK Pimpinan, Laporan..."
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Penanggung Jawab (PJ)
                  </label>
                  <select
                    value={pic}
                    onChange={(e) => setPic(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
                  >
                    {PJ_OPTIONS.map((pj) => (
                      <option key={pj} value={pj}>
                        {pj}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Target Terakreditasi (Min)
                  </label>
                  <input
                    type="text"
                    value={targetTerakreditasi}
                    onChange={(e) => setTargetTerakreditasi(e.target.value)}
                    placeholder="Standar minimal..."
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Target Akhir / Unggul (STAIIS)
                  </label>
                  <input
                    type="text"
                    value={targetUnggul}
                    onChange={(e) => setTargetUnggul(e.target.value)}
                    placeholder="Target akhir unggul..."
                    className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                disabled={isBusy}
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer disabled:opacity-50"
              >
                <Plus className="w-3.5 h-3.5" />
                {isBusy ? 'Menyimpan...' : 'Tambahkan ke Bank Data'}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-4 text-xs">
            {/* Step 1: Download Template */}
            <div className="rounded-xl bg-emerald-50/70 border border-emerald-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="font-bold text-emerald-950">
                  1. Gunakan Template Excel Resmi ({config.codeLabel})
                </div>
                <p className="text-[11px] text-emerald-800 leading-relaxed">
                  Unduh template berisi kolom baku (Kode Butir, Klaster/Kriteria, Judul, Aspek Penilaian, Sumber Data, PJ, Target Minimal, Target Akhir) beserta panduan pengisian.
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadIndicatorExcelTemplate(config)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Download className="w-3.5 h-3.5" />
                Unduh Template (.xlsx)
              </button>
            </div>

            {/* Step 2: Upload Excel */}
            <div className="space-y-2">
              <label className="block font-bold text-slate-800">
                2. Unggah File Excel (.xlsx, .xls, atau .csv)
              </label>
              <div className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/80 p-5 text-center space-y-2">
                <Upload className="w-6 h-6 text-slate-400 mx-auto" />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-slate-700">
                    {selectedFileName
                      ? `File dipilih: ${selectedFileName}`
                      : 'Pilih file Excel berisi daftar indikator yang ingin ditambahkan'}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Mendukung file Excel (.xlsx, .xls) maupun CSV hasil ekspor.
                  </p>
                </div>
                <div className="pt-1 flex items-center justify-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer">
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    {isParsingExcel ? 'Membaca file...' : 'Pilih File Excel'}
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".xlsx,.xls,.csv"
                      onChange={(e) => {
                        void handleExcelFileChange(e);
                      }}
                      className="sr-only"
                    />
                  </label>
                  {selectedFileName && (
                    <button
                      type="button"
                      onClick={resetExcelState}
                      className="px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold cursor-pointer"
                    >
                      Ganti File
                    </button>
                  )}
                </div>
              </div>
            </div>

            {excelError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700 font-medium">
                {excelError}
              </div>
            )}

            {/* Step 3: Validation Preview */}
            {excelResult && (
              <div className="space-y-3">
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
                    <div className="text-[10px] uppercase font-bold text-slate-500">
                      Total Baris ({excelResult.sheetName})
                    </div>
                    <div className="text-lg font-bold text-slate-900 font-mono tabular-nums">
                      {excelResult.totalRows}
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2">
                    <div className="text-[10px] uppercase font-bold text-emerald-700">
                      Siap Diimpor
                    </div>
                    <div className="text-lg font-bold text-emerald-900 font-mono tabular-nums">
                      {excelResult.validRows.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2">
                    <div className="text-[10px] uppercase font-bold text-rose-700">
                      Perlu Diperbaiki
                    </div>
                    <div className="text-lg font-bold text-rose-900 font-mono tabular-nums">
                      {excelResult.invalidRows.length}
                    </div>
                  </div>
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <div className="max-h-60 overflow-y-auto">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-100 text-slate-700 uppercase sticky top-0">
                        <tr>
                          <th className="py-2 px-2.5 font-bold w-12">Baris</th>
                          <th className="py-2 px-2.5 font-bold w-24">Status</th>
                          <th className="py-2 px-2.5 font-bold w-28">Kode</th>
                          <th className="py-2 px-2.5 font-bold w-32">Klaster/Kriteria</th>
                          <th className="py-2 px-2.5 font-bold w-36">PJ</th>
                          <th className="py-2 px-2.5 font-bold">Aspek Penilaian &amp; Catatan</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200 bg-white">
                        {excelResult.allRows.map((row) => (
                          <tr
                            key={`${row.rowNumber}-${row.draft.code}`}
                            className={row.valid ? '' : 'bg-rose-50/60'}
                          >
                            <td className="py-2 px-2.5 font-mono text-slate-500">
                              {row.rowNumber}
                            </td>
                            <td className="py-2 px-2.5">
                              {row.valid ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                  Valid
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                  Error
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-2.5 font-mono font-bold text-slate-900">
                              {row.draft.code || '-'}
                            </td>
                            <td className="py-2 px-2.5 text-slate-700">
                              {row.draft.groupId}
                            </td>
                            <td className="py-2 px-2.5 text-slate-700">
                              {row.draft.pic}
                            </td>
                            <td className="py-2 px-2.5 text-slate-700">
                              <p className="line-clamp-2">{row.draft.aspek || '-'}</p>
                              {row.errors.length > 0 && (
                                <p className="text-[10px] text-rose-700 font-semibold mt-0.5">
                                  {row.errors.join(' ')}
                                </p>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
              <button
                type="button"
                disabled={isBusy}
                onClick={onClose}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={
                  isBusy ||
                  isParsingExcel ||
                  !excelResult ||
                  excelResult.validRows.length === 0
                }
                onClick={() => {
                  void handleConfirmExcelImport();
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-600 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                {isBusy
                  ? 'Mengimpor...'
                  : excelResult && excelResult.validRows.length > 0
                    ? `Impor ${excelResult.validRows.length} Indikator ke Bank Data`
                    : 'Impor ke Bank Data'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export interface NewCycleDraft {
  tahunAkademik: string;
  tanggalAudit: string;
  ketuaAuditor: string;
  anggotaAuditor: string;
  kaprodiAuditee: string;
  scopeMode: 'ALL' | 'COPY_CURRENT' | 'EMPTY';
  evaluationMode: 'CLEAN' | 'COPY_CURRENT';
}

interface NewCycleModalProps {
  isOpen: boolean;
  config: InstrumentConfig;
  currentSession: {
    tahunAkademik: string;
    ketuaAuditor: string;
    anggotaAuditor: string;
    kaprodiAuditee: string;
  };
  hasExistingCycle?: boolean;
  totalItemsCount: number;
  currentSelectedCount: number;
  isBusy: boolean;
  onClose: () => void;
  onSubmit: (draft: NewCycleDraft) => Promise<void>;
}

export const NewCycleModal: React.FC<NewCycleModalProps> = ({
  isOpen,
  config,
  currentSession,
  hasExistingCycle = true,
  totalItemsCount,
  currentSelectedCount,
  isBusy,
  onClose,
  onSubmit,
}) => {
  const [tahunAkademik, setTahunAkademik] = useState('2026/2027 (Siklus AMI VI)');
  const [tanggalAudit, setTanggalAudit] = useState(
    new Date().toISOString().slice(0, 10)
  );
  const [ketuaAuditor, setKetuaAuditor] = useState(currentSession.ketuaAuditor);
  const [anggotaAuditor, setAnggotaAuditor] = useState(
    currentSession.anggotaAuditor
  );
  const [kaprodiAuditee, setKaprodiAuditee] = useState(
    currentSession.kaprodiAuditee
  );
  const [scopeMode, setScopeMode] = useState<'ALL' | 'COPY_CURRENT' | 'EMPTY'>(
    'EMPTY'
  );
  const [evaluationMode, setEvaluationMode] = useState<'CLEAN' | 'COPY_CURRENT'>(
    'CLEAN'
  );
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setKetuaAuditor(currentSession.ketuaAuditor);
      setAnggotaAuditor(currentSession.anggotaAuditor);
      setKaprodiAuditee(currentSession.kaprodiAuditee);
      setTanggalAudit(new Date().toISOString().slice(0, 10));
      if (!hasExistingCycle) {
        setScopeMode('EMPTY');
        setEvaluationMode('CLEAN');
      }
      setErrorMsg('');
    }
  }, [isOpen, currentSession, hasExistingCycle]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = tahunAkademik.trim();
    if (!trimmedName) {
      setErrorMsg('Nama siklus / tahun akademik wajib diisi.');
      return;
    }
    if (!ketuaAuditor.trim() || !kaprodiAuditee.trim()) {
      setErrorMsg('Ketua auditor dan pimpinan auditee wajib diisi.');
      return;
    }
    setErrorMsg('');
    await onSubmit({
      tahunAkademik: trimmedName.slice(0, 120),
      tanggalAudit: tanggalAudit || new Date().toISOString().slice(0, 10),
      ketuaAuditor: ketuaAuditor.trim().slice(0, 150),
      anggotaAuditor: anggotaAuditor.trim().slice(0, 250),
      kaprodiAuditee: kaprodiAuditee.trim().slice(0, 150),
      scopeMode,
      evaluationMode,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-cycle-modal-title"
    >
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl max-w-xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div>
            <h3 id="new-cycle-modal-title" className="text-base font-bold text-slate-900">
              Buat Siklus Audit Baru
            </h3>
            <p className="text-xs text-slate-500">
              {config.shortLabel} · Anda dapat memilih indikator yang diaudit setelah siklus dibuat.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            aria-label="Tutup modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Nama Siklus / Tahun Akademik
              </label>
              <input
                type="text"
                maxLength={120}
                value={tahunAkademik}
                onChange={(e) => setTahunAkademik(e.target.value)}
                placeholder="Misal: 2026/2027 (Siklus AMI VI)"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tanggal Audit Lapangan
              </label>
              <input
                type="date"
                value={tanggalAudit}
                onChange={(e) => setTanggalAudit(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Ketua Tim Auditor
              </label>
              <input
                type="text"
                maxLength={150}
                value={ketuaAuditor}
                onChange={(e) => setKetuaAuditor(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Auditee / Pimpinan Unit
              </label>
              <input
                type="text"
                maxLength={150}
                value={kaprodiAuditee}
                onChange={(e) => setKaprodiAuditee(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Anggota Tim Auditor
            </label>
            <input
              type="text"
              maxLength={250}
              value={anggotaAuditor}
              onChange={(e) => setAnggotaAuditor(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 focus:outline-none focus:border-brand-700"
            />
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="font-semibold text-slate-800">
              Pemilihan Awal Indikator yang Diaudit
            </div>
            <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="radio"
                name="scopeMode"
                checked={scopeMode === 'EMPTY'}
                onChange={() => setScopeMode('EMPTY')}
                className="mt-0.5 text-brand-700"
              />
              <div>
                <div className="font-semibold text-slate-900">
                  Pilih manual setelah siklus dibuat (0 dari {totalItemsCount} dipilih)
                </div>
                <div className="text-[11px] text-slate-500">
                  Cocok jika hanya sebagian indikator atau klaster tertentu yang akan diaudit pada siklus ini.
                </div>
              </div>
            </label>

            {hasExistingCycle && (
              <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="radio"
                  name="scopeMode"
                  checked={scopeMode === 'COPY_CURRENT'}
                  onChange={() => setScopeMode('COPY_CURRENT')}
                  className="mt-0.5 text-brand-700"
                />
                <div>
                  <div className="font-semibold text-slate-900">
                    Salin pilihan indikator dari siklus saat ini ({currentSelectedCount} dari {totalItemsCount} butir)
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Menggunakan daftar indikator aktif yang sama lalu dapat disesuaikan lagi.
                  </div>
                </div>
              </label>
            )}

            <label className="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
              <input
                type="radio"
                name="scopeMode"
                checked={scopeMode === 'ALL'}
                onChange={() => setScopeMode('ALL')}
                className="mt-0.5 text-brand-700"
              />
              <div>
                <div className="font-semibold text-slate-900">
                  Audit seluruh indikator instrumen ({totalItemsCount} butir)
                </div>
                <div className="text-[11px] text-slate-500">
                  Semua indikator langsung aktif dan dapat dicentang ulang kapan saja.
                </div>
              </div>
            </label>
          </div>

          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="font-semibold text-slate-800">
              Data Target Bertahap &amp; Realisasi Awal
            </div>
            <div className={`grid grid-cols-1 ${hasExistingCycle ? 'sm:grid-cols-2' : ''} gap-2`}>
              <label className="flex items-start gap-2 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                <input
                  type="radio"
                  name="evaluationMode"
                  checked={evaluationMode === 'CLEAN'}
                  onChange={() => setEvaluationMode('CLEAN')}
                  className="mt-0.5 text-brand-700"
                />
                <div>
                  <div className="font-semibold text-slate-900">Mulai Kosong (Bersih)</div>
                  <div className="text-[11px] text-slate-500">
                    Target bertahap, realisasi, dan status dikosongkan untuk siklus baru.
                  </div>
                </div>
              </label>

              {hasExistingCycle && (
                <label className="flex items-start gap-2 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <input
                    type="radio"
                    name="evaluationMode"
                    checked={evaluationMode === 'COPY_CURRENT'}
                    onChange={() => setEvaluationMode('COPY_CURRENT')}
                    className="mt-0.5 text-brand-700"
                  />
                  <div>
                    <div className="font-semibold text-slate-900">Salin dari Siklus Ini</div>
                    <div className="text-[11px] text-slate-500">
                      Bawa target siklus, realisasi &amp; catatan RTL sebagai dasar siklus baru.
                    </div>
                  </div>
                </label>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            {isBusy ? 'Menyiapkan Siklus...' : 'Buat & Aktifkan Siklus'}
          </button>
        </div>
      </form>
    </div>
  );
};

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm no-print"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const toneStyle =
          toast.tone === 'success'
            ? 'bg-emerald-950 text-white border-emerald-700'
            : toast.tone === 'warning'
              ? 'bg-amber-950 text-white border-amber-700'
              : toast.tone === 'error'
                ? 'bg-rose-950 text-white border-rose-700'
                : 'bg-slate-900 text-white border-slate-700';

        return (
          <div
            key={toast.id}
            className={`px-4 py-3 rounded-xl border text-xs font-medium shadow-xl flex items-center justify-between gap-3 ${toneStyle}`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-white/70 hover:text-white cursor-pointer"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export interface CustomRiskDraft {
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
  pic: string;
  targetWaktu: string;
}

interface AddRiskModalProps {
  isOpen: boolean;
  config: InstrumentConfig;
  existingRiskCodes: string[];
  auditItems: AuditItem[];
  isBusy: boolean;
  onClose: () => void;
  onSubmit: (draft: CustomRiskDraft) => Promise<void>;
}

export const AddRiskModal: React.FC<AddRiskModalProps> = ({
  isOpen,
  config,
  existingRiskCodes,
  auditItems,
  isBusy,
  onClose,
  onSubmit,
}) => {
  const defaultGov = RISK_GOVERNANCE_ROWS[3]; // Bidang I default
  const [kodeRisiko, setKodeRisiko] = useState('');
  const [indikatorTerkait, setIndikatorTerkait] = useState('');
  const [kategoriRisiko, setKategoriRisiko] = useState('1. Risiko Akademik');
  const [sptTerdampak, setSptTerdampak] = useState('Standar Isi & Proses Pembelajaran');
  const [unitKerja, setUnitKerja] = useState(defaultGov.unitKerja);
  const [riskOwner, setRiskOwner] = useState(defaultGov.pejabatPic);
  const [pernyataanRisiko, setPernyataanRisiko] = useState('');
  const [penyebabRisiko, setPenyebabRisiko] = useState('');
  const [dampakRisiko, setDampakRisiko] = useState('');
  const [pengendalianEksisting, setPengendalianEksisting] = useState('');
  const [kemungkinan, setKemungkinan] = useState(3);
  const [dampak, setDampak] = useState(3);
  const [rencanaMitigasi, setRencanaMitigasi] = useState('');
  const [pic, setPic] = useState(config.defaultPic);
  const [targetWaktu, setTargetWaktu] = useState('2027-02-28');
  const [errorMsg, setErrorMsg] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setPic(config.defaultPic);
      setErrorMsg('');
    }
  }, [isOpen, config.defaultPic]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = kodeRisiko.trim();
    const trimmedRisk = pernyataanRisiko.trim();

    if (!trimmedCode || !trimmedRisk) {
      setErrorMsg('Kode risiko dan pernyataan risiko wajib diisi.');
      return;
    }
    if (!/^[a-zA-Z0-9._-]+$/.test(trimmedCode)) {
      setErrorMsg(
        'Kode risiko hanya boleh mengandung huruf, angka, titik (.), garis bawah (_), atau tanda hubung (-).'
      );
      return;
    }
    if (
      existingRiskCodes.some((c) => c.toLowerCase() === trimmedCode.toLowerCase())
    ) {
      setErrorMsg(`Kode risiko "${trimmedCode}" sudah terdaftar pada instrumen ini.`);
      return;
    }

    setErrorMsg('');
    await onSubmit({
      kodeRisiko: trimmedCode,
      indikatorTerkait,
      kategoriRisiko: kategoriRisiko.trim() || '1. Risiko Akademik',
      sptTerdampak: sptTerdampak.trim() || 'Standar Isi & Proses Pembelajaran',
      unitKerja: unitKerja.trim() || defaultGov.unitKerja,
      riskOwner: riskOwner.trim() || defaultGov.pejabatPic,
      pernyataanRisiko: trimmedRisk,
      penyebabRisiko: penyebabRisiko.trim(),
      dampakRisiko: dampakRisiko.trim(),
      pengendalianEksisting: pengendalianEksisting.trim(),
      kemungkinan,
      dampak,
      rencanaMitigasi: rencanaMitigasi.trim(),
      pic: pic.trim() || config.defaultPic,
      targetWaktu: targetWaktu || '2027-02-28',
    });

    setKodeRisiko('');
    setIndikatorTerkait('');
    setPernyataanRisiko('');
    setPenyebabRisiko('');
    setDampakRisiko('');
    setPengendalianEksisting('');
    setRencanaMitigasi('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-risk-modal-title"
    >
      <form
        onSubmit={handleSave}
        className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-4 max-h-[90vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between border-b border-slate-200 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-brand-900 text-gold-400 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div>
              <h3 id="add-risk-modal-title" className="text-base font-bold text-slate-900">
                Tambah Register Risiko Baru
              </h3>
              <p className="text-xs text-slate-500">{config.shortLabel}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
            aria-label="Tutup modal risiko"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="space-y-3 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Kode Risiko
              </label>
              <input
                type="text"
                maxLength={64}
                value={kodeRisiko}
                onChange={(e) => setKodeRisiko(e.target.value)}
                placeholder={`Misal: MR-${config.id === 'LAMDIK_PBA' ? 'PBA' : config.id === 'IAPTS' ? 'ASH' : 'IAPT'}-10`}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 font-mono focus:outline-none focus:border-brand-700"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Tautan Indikator AMI (Opsional)
              </label>
              <select
                value={indikatorTerkait}
                onChange={(e) => setIndikatorTerkait(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
              >
                <option value="">Umum / Sasaran Renop</option>
                {auditItems.map((ai) => (
                  <option key={ai.id} value={ai.code}>
                    {ai.code} — {ai.aspek.slice(0, 55)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Kategori Risiko
              </label>
              <select
                value={kategoriRisiko}
                onChange={(e) => setKategoriRisiko(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
              >
                {[
                  '1. Risiko Akademik',
                  '2. Risiko SDM & Dosen',
                  '3. Risiko Kemahasiswaan & Lulusan',
                  '4. Risiko Penelitian & PkM',
                  '5. Risiko Keuangan & Tata Kelola',
                  '6. Risiko Infrastruktur-TI',
                  '7. Risiko Kepatuhan & Akreditasi',
                  "8. Risiko Kepesantrenan & Ma'had",
                ].map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                SPT Terdampak (Standar Perguruan Tinggi)
              </label>
              <select
                value={sptTerdampak}
                onChange={(e) => setSptTerdampak(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
              >
                {[
                  'Standar Isi & Proses Pembelajaran',
                  'Standar Kompetensi Lulusan',
                  'Standar Penilaian Pembelajaran',
                  'Standar Dosen & Tenaga Kependidikan',
                  'Standar Sarana Prasarana & Pengelolaan',
                  'Standar Pembiayaan & Akuntabilitas',
                  'Standar Penelitian & Pengabdian kepada Masyarakat',
                  'Standar Tata Pamong & Penjaminan Mutu',
                ].map((spt) => (
                  <option key={spt} value={spt}>
                    {spt}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Unit Kerja (Risk Governance)
              </label>
              <select
                value={unitKerja}
                onChange={(e) => {
                  const nextU = e.target.value;
                  setUnitKerja(nextU);
                  const gov = RISK_GOVERNANCE_ROWS.find((g) => g.unitKerja === nextU);
                  if (gov) setRiskOwner(gov.pejabatPic);
                }}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
              >
                {RISK_GOVERNANCE_ROWS.map((g) => (
                  <option key={g.unitKerja} value={g.unitKerja}>
                    {g.unitKerja}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Risk Owner
              </label>
              <input
                type="text"
                maxLength={150}
                value={riskOwner}
                onChange={(e) => setRiskOwner(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Uraian / Pernyataan Risiko
            </label>
            <textarea
              rows={2}
              maxLength={1000}
              value={pernyataanRisiko}
              onChange={(e) => setPernyataanRisiko(e.target.value)}
              placeholder="Contoh: Ketergantungan sistem tunggal SIAKAD berisiko menghambat layanan administrasi & pelaporan PDDIKTI..."
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Sumber / Akar Penyebab Risiko
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={penyebabRisiko}
                onChange={(e) => setPenyebabRisiko(e.target.value)}
                placeholder="Kondisi pemicu internal/eksternal..."
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Dampak Risiko
              </label>
              <textarea
                rows={2}
                maxLength={1000}
                value={dampakRisiko}
                onChange={(e) => setDampakRisiko(e.target.value)}
                placeholder="Konsekuensi terhadap layanan, lulusan, atau akreditasi..."
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Dampak Inheren (D: 1–5)
              </label>
              <select
                value={dampak}
                onChange={(e) => setDampak(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {IMPACT_LABELS[n]}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Kemungkinan Inheren (K: 1–5)
              </label>
              <select
                value={kemungkinan}
                onChange={(e) => setKemungkinan(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 bg-white focus:outline-none focus:border-brand-700"
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <option key={n} value={n}>
                    {LIKELIHOOD_LABELS[n]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Proses / Prosedur / Program Pengendalian Berjalan
            </label>
            <textarea
              rows={2}
              maxLength={2000}
              value={pengendalianEksisting}
              onChange={(e) => setPengendalianEksisting(e.target.value)}
              placeholder="Contoh: Monev berkala ketercapaian CPL, audit RPS OBE, migrasi server SIAKAD..."
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
            />
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              Rencana Mitigasi &amp; Tindak Lanjut (Jembatan ke RTL/ATL)
            </label>
            <textarea
              rows={2}
              maxLength={2000}
              value={rencanaMitigasi}
              onChange={(e) => setRencanaMitigasi(e.target.value)}
              placeholder="Langkah mitigasi terukur untuk menurunkan skor D × K..."
              className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                PIC Pelaksana
              </label>
              <input
                type="text"
                maxLength={200}
                value={pic}
                onChange={(e) => setPic(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Target Waktu Mitigasi
              </label>
              <input
                type="date"
                value={targetWaktu}
                onChange={(e) => setTargetWaktu(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-2.5 py-2 focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-slate-200">
          <button
            type="button"
            disabled={isBusy}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 text-white text-xs font-semibold hover:bg-brand-800 cursor-pointer disabled:opacity-50"
          >
            <Plus className="w-3.5 h-3.5" />
            {isBusy ? 'Menyimpan...' : 'Simpan ke Register Risiko'}
          </button>
        </div>
      </form>
    </div>
  );
};
