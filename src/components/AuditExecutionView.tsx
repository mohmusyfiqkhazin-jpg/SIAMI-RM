import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileCheck2,
  FolderOpen,
  Loader2,
  RotateCcw,
  Search,
  ShieldAlert,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  PJ_OPTIONS,
  STATUS_CATEGORIES,
  STATUS_META,
  resolveEffectivePj,
} from '../data/instruments';
import { getRiskScoreMeta } from '../data/riskManagement';
import {
  AuditEvidenceAnalysisResult,
  analyzeAuditEvidence,
  extractEvidenceFileName,
  isUploadedEvidenceUrl,
} from '../lib/evidenceUpload';
import {
  AuditItem,
  AuditSession,
  InstrumentConfig,
  RiskItem,
  StatusCapaian,
  WorkspaceTab,
} from '../types';
import { EvidenceFileUploader } from './EvidenceFileUploader';
import { PjSelect } from './PjSelect';

type AuditCompletionFilter =
  | 'ALL'
  | 'NO_REALISASI'
  | 'NO_EVIDEN'
  | 'HAS_EVIDEN'
  | 'TEMUAN';

interface EditableTextareaProps {
  value: string;
  placeholder: string;
  ariaLabel: string;
  rows?: number;
  maxLength?: number;
  onCommit: (nextValue: string) => void;
}

const EditableTextarea: React.FC<EditableTextareaProps> = ({
  value,
  placeholder,
  ariaLabel,
  rows = 4,
  maxLength = 4000,
  onCommit,
}) => {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <textarea
      rows={rows}
      maxLength={maxLength}
      aria-label={ariaLabel}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== value) {
          onCommit(draft);
        }
      }}
      placeholder={placeholder}
      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-800 leading-relaxed focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600/20"
    />
  );
};

interface AiProposalEntry extends AuditEvidenceAnalysisResult {
  fileName: string;
}

interface AuditExecutionViewProps {
  config: InstrumentConfig;
  session: AuditSession;
  hasActiveCycle: boolean;
  items: AuditItem[];
  totalCycleItemsCount: number;
  riskItems: RiskItem[];
  isOperatorLpm?: boolean;
  lockedDivision?: string | null;
  onUpdateItemField: (
    itemId: string,
    field: 'realisasi' | 'evidenceLink' | 'catatanRtl' | 'status' | 'pic',
    value: string
  ) => void;
  onApplyAiAuditResult: (
    itemId: string,
    payload: {
      realisasi: string;
      status: StatusCapaian;
      catatanRtl?: string;
    }
  ) => Promise<void>;
  onToast?: (
    message: string,
    type?: 'success' | 'info' | 'warning' | 'error'
  ) => void;
  onNavigateTab: (tab: WorkspaceTab) => void;
}

export const AuditExecutionView: React.FC<AuditExecutionViewProps> = ({
  config,
  session,
  hasActiveCycle,
  items,
  totalCycleItemsCount,
  riskItems,
  isOperatorLpm = true,
  lockedDivision = null,
  onUpdateItemField,
  onApplyAiAuditResult,
  onToast,
  onNavigateTab,
}) => {
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [pjFilter, setPjFilter] = useState<string>('ALL');
  const [completionFilter, setCompletionFilter] =
    useState<AuditCompletionFilter>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [autoAnalyzeOnUpload, setAutoAnalyzeOnUpload] = useState<boolean>(true);
  const [analyzingIds, setAnalyzingIds] = useState<Record<string, boolean>>({});
  const [aiProposals, setAiProposals] = useState<Record<string, AiProposalEntry>>({});
  const [aiErrors, setAiErrors] = useState<Record<string, string>>({});

  const runAiAnalysis = async (
    item: AuditItem,
    source: { file?: File; evidenceUrl?: string }
  ) => {
    setAnalyzingIds((prev) => ({ ...prev, [item.id]: true }));
    setAiErrors((prev) => {
      const next = { ...prev };
      delete next[item.id];
      return next;
    });

    try {
      const fileName =
        source.file?.name || extractEvidenceFileName(source.evidenceUrl || item.evidenceLink);
      const result = await analyzeAuditEvidence({
        file: source.file,
        evidenceUrl: source.evidenceUrl,
        fileName,
        indicator: {
          code: item.code,
          groupName: item.groupName,
          indikatorJudul: item.indikatorJudul,
          aspek: item.aspek,
          sumberData: item.sumberData,
          targetTerakreditasi: item.targetTerakreditasi,
          targetUnggul: item.targetUnggul,
          targetSiklus: item.targetSiklus,
          tahunAkademik: session.tahunAkademik,
          unitName: config.unitName,
        },
      });

      await onApplyAiAuditResult(item.id, {
        realisasi: result.realisasi,
        status: result.status,
      });

      setAiProposals((prev) => ({
        ...prev,
        [item.id]: {
          ...result,
          fileName: fileName || 'Berkas Eviden',
        },
      }));

      onToast?.(
        `AI mengisi Realisasi & Status "${result.status}" untuk ${item.code}`,
        'success'
      );
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : 'Gagal membaca berkas eviden dengan AI.';
      setAiErrors((prev) => ({ ...prev, [item.id]: message }));
      onToast?.(`${item.code}: ${message}`, 'warning');
    } finally {
      setAnalyzingIds((prev) => {
        const next = { ...prev };
        delete next[item.id];
        return next;
      });
    }
  };

  const riskByIndicator = useMemo(() => {
    const map = new Map<string, RiskItem>();
    for (const r of riskItems) {
      if (r.indikatorTerkait && !map.has(r.indikatorTerkait)) {
        map.set(r.indikatorTerkait, r);
      }
    }
    return map;
  }, [riskItems]);

  const metrics = useMemo(() => {
    let realisasiFilled = 0;
    let evidenceUploaded = 0;
    let compliantCount = 0;
    let findingCount = 0;

    for (const it of items) {
      if (it.realisasi.trim().length > 0) realisasiFilled += 1;
      if (isUploadedEvidenceUrl(it.evidenceLink)) {
        evidenceUploaded += 1;
      }
      if (it.status === 'Tidak mencapai target') {
        findingCount += 1;
      } else if (
        it.status === 'mencapai target terakreditasi' ||
        it.status === 'mencapai target unggul' ||
        it.status === 'melampaui target unggul'
      ) {
        compliantCount += 1;
      }
    }

    return {
      total: items.length,
      realisasiFilled,
      evidenceUploaded,
      compliantCount,
      findingCount,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const effectivePj = resolveEffectivePj(item);
      if (groupFilter !== 'ALL' && item.groupId !== groupFilter) return false;
      if (pjFilter !== 'ALL' && effectivePj !== pjFilter) return false;

      if (statusFilter !== 'ALL') {
        if (statusFilter === 'BELUM_DIISI') {
          if (item.status && STATUS_CATEGORIES.includes(item.status)) return false;
        } else if (item.status !== statusFilter) {
          return false;
        }
      }

      const hasValidEv = isUploadedEvidenceUrl(item.evidenceLink);
      if (completionFilter === 'NO_REALISASI' && item.realisasi.trim() !== '') {
        return false;
      }
      if (completionFilter === 'NO_EVIDEN' && hasValidEv) {
        return false;
      }
      if (completionFilter === 'HAS_EVIDEN' && !hasValidEv) {
        return false;
      }
      if (
        completionFilter === 'TEMUAN' &&
        item.status !== 'Tidak mencapai target' &&
        item.pencapaianTargetAkhir !== 'BELUM'
      ) {
        return false;
      }

      if (q) {
        const hay = [
          item.code,
          item.groupId,
          item.groupName,
          item.indikatorJudul,
          item.aspek,
          item.sumberData,
          item.targetSiklus || '',
          item.realisasi,
          extractEvidenceFileName(item.evidenceLink),
          item.evidenceLink,
          item.catatanRtl,
          item.status,
          effectivePj,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }

      return true;
    });
  }, [
    items,
    groupFilter,
    pjFilter,
    statusFilter,
    completionFilter,
    searchQuery,
  ]);

  const resetFilters = () => {
    setGroupFilter('ALL');
    setStatusFilter('ALL');
    setPjFilter('ALL');
    setCompletionFilter('ALL');
    setSearchQuery('');
  };

  if (!hasActiveCycle || items.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-8 sm:p-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center mx-auto">
          <SlidersHorizontal className="w-6 h-6" />
        </div>
        <div className="max-w-lg mx-auto space-y-1.5">
          <h2 className="text-base font-bold text-slate-900">
            {!hasActiveCycle
              ? 'Belum Ada Siklus Audit Aktif'
              : lockedDivision
                ? `Belum Ada Indikator Audit untuk ${lockedDivision}`
                : 'Belum Ada Indikator yang Dipilih untuk Diaudit pada Siklus Ini'}
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {lockedDivision
              ? `Pada siklus ${session.tahunAkademik}, Operator LPM belum menetapkan indikator yang menjadi tanggung jawab ${lockedDivision}. Hubungi Operator LPM jika terdapat indikator yang perlu dialokasikan ke bagian Anda.`
              : 'Menu Audit tersinkronisasi langsung dengan indikator yang dipilih pada menu Siklus. Silakan buat siklus atau centang indikator yang akan diaudit pada menu Siklus terlebih dahulu.'}
          </p>
        </div>
        {isOperatorLpm && (
          <button
            type="button"
            onClick={() => onNavigateTab('siklus')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer"
          >
            <SlidersHorizontal className="w-4 h-4 text-gold-400" />
            Buka Menu Siklus
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Cycle Synchronization Banner */}
      <section className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-brand-800">
              <FileCheck2 className="w-3.5 h-3.5" />
              Pelaksanaan Audit Lapangan &amp; Upload Berkas Eviden
            </div>
            <h2 className="text-lg font-bold text-slate-900 font-display">
              Lembar Kerja Audit — {config.shortLabel}
              {lockedDivision ? ` (${lockedDivision})` : ''}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed max-w-3xl">
              Menampilkan <strong>{items.length}</strong>{' '}
              {lockedDivision
                ? `indikator milik ${lockedDivision}`
                : `dari ${totalCycleItemsCount} indikator yang dipilih`}{' '}
              pada siklus <strong>{session.tahunAkademik}</strong> (Auditee:{' '}
              <strong>{session.kaprodiAuditee}</strong>). Setiap perubahan Realisasi Audit, Berkas Eviden yang diunggah, Status Capaian, dan Catatan RTL otomatis tersinkronisasi ke{' '}
              <strong>Manajemen Risiko</strong>, <strong>RTM (RTL)</strong>,{' '}
              <strong>Pengendalian RTL (ATL)</strong>, dan{' '}
              <strong>Peningkatan Mutu</strong>.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0 no-print">
            {isOperatorLpm && (
              <button
                type="button"
                onClick={() => onNavigateTab('siklus')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                Siklus
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigateTab('manajemen-risiko')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-semibold transition cursor-pointer"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              Manajemen Risiko
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('rtm')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-brand-200 bg-brand-50 hover:bg-brand-100 text-brand-900 text-xs font-semibold transition cursor-pointer"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              RTM (RTL)
            </button>
          </div>
        </div>

        {/* AI Auto-Fill Highlight Bar */}
        <div className="rounded-xl border border-brand-200 bg-gradient-to-r from-brand-50 via-emerald-50/60 to-white px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <div className="flex items-start gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-brand-900 text-gold-400 flex items-center justify-center shrink-0 mt-0.5">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-brand-950 flex flex-wrap items-center gap-2">
                <span>Pembacaan Berkas &amp; Pengisian Otomatis AI</span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-md border ${
                    autoAnalyzeOnUpload
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                      : 'bg-slate-100 text-slate-600 border-slate-300'
                  }`}
                >
                  {autoAnalyzeOnUpload ? 'Otomatis Aktif' : 'Mode Manual'}
                </span>
              </div>
              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                Cukup unggah berkas eviden (PDF, Word .docx, Excel .xlsx/.csv, teks, atau foto dokumen) — AI membaca isi berkas, membandingkannya dengan target siklus &amp; unggul, lalu otomatis mengisi <strong>Realisasi Audit</strong> dan mengusulkan <strong>Status Pelampauan</strong>.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setAutoAnalyzeOnUpload((prev) => !prev)}
            className={`shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
              autoAnalyzeOnUpload
                ? 'bg-brand-900 border-brand-900 text-white hover:bg-brand-800'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-gold-400" />
            {autoAnalyzeOnUpload ? 'Nonaktifkan Auto-Isi AI' : 'Aktifkan Auto-Isi AI'}
          </button>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 pt-2 border-t border-slate-100">
          <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-slate-500">
              Indikator Siklus
            </div>
            <div className="text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
              {metrics.total}
            </div>
          </div>
          <div className="rounded-xl border border-blue-200 bg-blue-50/70 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-blue-800">
              Realisasi Terisi
            </div>
            <div className="text-xl font-bold text-blue-950 font-mono tabular-nums mt-0.5">
              {metrics.realisasiFilled}
              <span className="text-xs font-normal text-blue-700">/{metrics.total}</span>
            </div>
          </div>
          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-emerald-800">
              Eviden Terunggah
            </div>
            <div className="text-xl font-bold text-emerald-950 font-mono tabular-nums mt-0.5">
              {metrics.evidenceUploaded}
              <span className="text-xs font-normal text-emerald-700">/{metrics.total}</span>
            </div>
          </div>
          <div className="rounded-xl border border-teal-200 bg-teal-50/70 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-teal-800">
              Memenuhi Target
            </div>
            <div className="text-xl font-bold text-teal-950 font-mono tabular-nums mt-0.5">
              {metrics.compliantCount}
            </div>
          </div>
          <div className="rounded-xl border border-rose-200 bg-rose-50/70 px-3.5 py-2.5">
            <div className="text-[11px] font-semibold text-rose-800">
              Temuan (Belum Tercapai)
            </div>
            <div className="text-xl font-bold text-rose-950 font-mono tabular-nums mt-0.5">
              {metrics.findingCount}
            </div>
          </div>
        </div>
      </section>

      {/* Filters Panel */}
      <section className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 no-print">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-xs font-bold text-slate-800">
            Filter Indikator Siklus ({filteredItems.length} ditampilkan)
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Filter
          </button>
        </div>

        {/* Group Quick Pills */}
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => setGroupFilter('ALL')}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
              groupFilter === 'ALL'
                ? 'bg-brand-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            Semua ({items.length})
          </button>
          {config.groups.map((grp) => {
            const count = items.filter((it) => it.groupId === grp.id).length;
            if (count === 0) return null;
            const isActive = groupFilter === grp.id;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => setGroupFilter(grp.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer inline-flex items-center gap-1.5 ${
                  isActive
                    ? 'bg-brand-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                <span>
                  {config.id === 'LAMDIK_PBA'
                    ? `${grp.id} · ${grp.name.split('(')[0].trim()}`
                    : grp.name}
                </span>
                <span
                  className={`font-mono text-[10px] tabular-nums ${
                    isActive ? 'text-emerald-200' : 'text-slate-500'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Dropdown & Search Controls */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="lg:col-span-2">
            <label
              htmlFor="audit-search"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Pencarian Audit
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="audit-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode, aspek, realisasi, nama berkas eviden, PJ..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="audit-completion"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Kelengkapan Audit &amp; Eviden
            </label>
            <select
              id="audit-completion"
              value={completionFilter}
              onChange={(e) =>
                setCompletionFilter(e.target.value as AuditCompletionFilter)
              }
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:border-brand-700"
            >
              <option value="ALL">Semua Kelengkapan</option>
              <option value="NO_REALISASI">Belum Ada Realisasi</option>
              <option value="NO_EVIDEN">Belum Upload Eviden</option>
              <option value="HAS_EVIDEN">Sudah Upload Eviden</option>
              <option value="TEMUAN">Temuan (Perlu RTL/ATL)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="audit-status"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Kesimpulan Audit
            </label>
            <select
              id="audit-status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:border-brand-700"
            >
              <option value="ALL">Semua Status Capaian</option>
              <option value="melampaui target unggul">Melampaui Target Unggul</option>
              <option value="mencapai target unggul">Mencapai Target Unggul</option>
              <option value="mencapai target terakreditasi">Mencapai Target Terakreditasi</option>
              <option value="Tidak mencapai target">Tidak Mencapai Target (Temuan)</option>
              <option value="BELUM_DIISI">Belum Diisi</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="audit-pj"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Penanggung Jawab (PJ)
            </label>
            <select
              id="audit-pj"
              disabled={Boolean(lockedDivision)}
              value={lockedDivision || pjFilter}
              onChange={(e) => setPjFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:border-brand-700 disabled:bg-slate-100 disabled:text-slate-600"
            >
              {lockedDivision ? (
                <option value={lockedDivision}>{lockedDivision}</option>
              ) : (
                <>
                  <option value="ALL">Semua PJ Unit</option>
                  {PJ_OPTIONS.map((pj) => (
                    <option key={pj} value={pj}>
                      {pj}
                    </option>
                  ))}
                </>
              )}
            </select>
          </div>
        </div>
      </section>

      {/* Audit Worksheet Table */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto table-container">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-brand-950 text-white uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-3 font-bold w-48">Kode, Unit &amp; PJ</th>
                <th className="py-3.5 px-3 font-bold min-w-[250px]">
                  Aspek Penilaian &amp; Target Siklus
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[235px]">
                  Realisasi Audit
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[235px]">
                  Berkas Eviden (Upload)
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[215px]">
                  Kesimpulan Audit &amp; Sinkronisasi
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[230px]">
                  Catatan Temuan, Risiko &amp; RTL
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center text-slate-500">
                    <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-700">
                      Tidak ada indikator audit yang cocok dengan filter saat ini.
                    </p>
                    <p className="text-xs text-slate-500 mt-1">
                      Ubah kata kunci pencarian atau klik &quot;Reset Filter&quot;.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const statusStyle = item.status
                    ? STATUS_META[item.status as Exclude<StatusCapaian, ''>]
                    : null;
                  const linkedRisk = riskByIndicator.get(item.code);
                  const riskMeta = linkedRisk
                    ? getRiskScoreMeta(linkedRisk.kemungkinan, linkedRisk.dampak)
                    : null;

                  const isFinding =
                    item.status === 'Tidak mencapai target' ||
                    item.pencapaianTargetAkhir === 'BELUM';
                  const isImprovement =
                    item.pencapaianTargetAkhir === 'TERCAPAI' ||
                    item.status === 'mencapai target unggul' ||
                    item.status === 'melampaui target unggul';

                  return (
                    <tr
                      key={item.id}
                      className="align-top hover:bg-slate-50/75 transition"
                    >
                      {/* Kode, Klaster/Kriteria & PJ */}
                      <td className="py-3.5 px-3 space-y-1.5">
                        <div className="font-mono font-bold text-brand-950 text-xs tabular-nums">
                          {item.code}
                        </div>
                        <div className="text-[11px] font-semibold text-brand-800">
                          {config.itemCodePrefixLabel} {item.indikatorNo}
                        </div>
                        <div className="text-[11px] text-slate-500 leading-snug">
                          {config.id === 'LAMDIK_PBA' ? item.groupName : item.groupId}
                        </div>
                        <div className="pt-1">
                          <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Penanggung Jawab (PJ)
                          </span>
                          <PjSelect
                            compact
                            disabled={!isOperatorLpm}
                            ariaLabel={`PJ Audit ${item.code}`}
                            value={resolveEffectivePj(item)}
                            onChange={(val) => onUpdateItemField(item.id, 'pic', val)}
                          />
                        </div>
                      </td>

                      {/* Aspek & Target Siklus */}
                      <td className="py-3.5 px-3 space-y-2">
                        {config.id !== 'LAMDIK_PBA' && (
                          <p className="text-xs font-bold text-slate-800 leading-snug">
                            {item.indikatorJudul}
                          </p>
                        )}
                        <p className="text-xs text-slate-900 leading-relaxed font-medium">
                          {item.aspek}
                        </p>
                        <div className="rounded-lg bg-brand-50/70 border border-brand-200/80 px-2.5 py-1.5 text-[11px] text-brand-950">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-brand-800">
                            Target Siklus Ini ({session.tahunAkademik})
                          </span>
                          {item.targetSiklus?.trim()
                            ? item.targetSiklus
                            : 'Mengacu langsung Target Akhir (Unggul)'}
                        </div>
                        <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/80 px-2.5 py-1.5 text-[11px] text-emerald-950">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                            Target Akhir (Unggul)
                          </span>
                          {item.targetUnggul}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-700">
                            {config.id === 'LAMDIK_PBA' ? 'Rujukan DKPS:' : 'Sumber Data:'}
                          </span>{' '}
                          {item.sumberData}
                        </div>
                      </td>

                      {/* Realisasi Audit */}
                      <td className="py-3.5 px-3 space-y-1.5">
                        {analyzingIds[item.id] && (
                          <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-brand-50 border border-brand-200 text-[11px] font-semibold text-brand-900">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-700 shrink-0" />
                            <span>AI membaca berkas &amp; menyusun realisasi...</span>
                          </div>
                        )}
                        <EditableTextarea
                          rows={4}
                          ariaLabel={`Realisasi Audit ${item.code}`}
                          value={item.realisasi}
                          placeholder="Unggah berkas agar AI mengisi otomatis, atau tuliskan realisasi hasil audit..."
                          onCommit={(val) =>
                            onUpdateItemField(item.id, 'realisasi', val)
                          }
                        />
                        {aiProposals[item.id] ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-700">
                            <Sparkles className="w-3 h-3 shrink-0" />
                            Diisi otomatis AI dari {aiProposals[item.id].fileName} (dapat disunting)
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-500 block">
                            Tersinkron otomatis ke RTM, ATL &amp; Peningkatan Mutu
                          </span>
                        )}
                      </td>

                      {/* Berkas Eviden Upload */}
                      <td className="py-3.5 px-3 space-y-1.5">
                        <EvidenceFileUploader
                          ariaLabel={`Upload Berkas Eviden Audit ${item.code}`}
                          instrumentId={config.id}
                          cycleId={session.cycleId || item.cycleId || 'AKTIF'}
                          itemCode={item.code}
                          value={item.evidenceLink}
                          onCommit={(val) => {
                            onUpdateItemField(item.id, 'evidenceLink', val);
                            if (!val) {
                              setAiProposals((prev) => {
                                const next = { ...prev };
                                delete next[item.id];
                                return next;
                              });
                              setAiErrors((prev) => {
                                const next = { ...prev };
                                delete next[item.id];
                                return next;
                              });
                            }
                          }}
                          onFileUploaded={({ url, file }) => {
                            if (autoAnalyzeOnUpload) {
                              void runAiAnalysis(item, { file, evidenceUrl: url });
                            }
                          }}
                        />

                        {isUploadedEvidenceUrl(item.evidenceLink) && (
                          <button
                            type="button"
                            disabled={Boolean(analyzingIds[item.id])}
                            onClick={() =>
                              void runAiAnalysis(item, {
                                evidenceUrl: item.evidenceLink.trim(),
                              })
                            }
                            className="w-full inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-brand-200 bg-brand-50/70 hover:bg-brand-100 text-[11px] font-semibold text-brand-900 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed no-print"
                          >
                            {analyzingIds[item.id] ? (
                              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                            ) : (
                              <Sparkles className="w-3 h-3 text-brand-800 shrink-0" />
                            )}
                            {analyzingIds[item.id]
                              ? 'AI Menganalisis Berkas...'
                              : aiProposals[item.id]
                                ? 'Analisis Ulang dengan AI'
                                : 'Baca Berkas & Isi Otomatis (AI)'}
                          </button>
                        )}

                        {aiErrors[item.id] && (
                          <div className="flex items-start gap-1 text-[10px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2 py-1.5">
                            <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
                            <span>{aiErrors[item.id]}</span>
                          </div>
                        )}

                        {!isUploadedEvidenceUrl(item.evidenceLink) && (
                          <p className="text-[10px] text-slate-500 leading-snug">
                            Unggah berkas eviden agar AI otomatis mengisi Realisasi &amp; Status Pelampauan.
                          </p>
                        )}
                      </td>

                      {/* Kesimpulan Audit & Live Sync Links */}
                      <td className="py-3.5 px-3 space-y-2">
                        {analyzingIds[item.id] && (
                          <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-brand-50 border border-brand-200 text-[10px] font-semibold text-brand-900">
                            <Loader2 className="w-3 h-3 animate-spin text-brand-700 shrink-0" />
                            <span>Menentukan status pelampauan...</span>
                          </div>
                        )}
                        <select
                          aria-label={`Status Capaian Audit ${item.code}`}
                          value={item.status}
                          onChange={(e) =>
                            onUpdateItemField(item.id, 'status', e.target.value)
                          }
                          className={`w-full rounded-xl border px-2.5 py-2 text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-600/20 ${
                            statusStyle
                              ? statusStyle.selectClass
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          <option value="">-- Belum Diisi --</option>
                          {STATUS_CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>

                        {aiProposals[item.id] && (
                          <div className="rounded-lg border border-brand-200/80 bg-brand-50/50 p-2 space-y-1.5 text-[10px]">
                            <div className="font-bold text-brand-900 flex items-center gap-1">
                              <Sparkles className="w-3 h-3 text-brand-700 shrink-0" />
                              Usulan &amp; Alasan AI:
                            </div>
                            <p className="text-slate-700 leading-relaxed">
                              {aiProposals[item.id].alasanStatus ||
                                `Status "${aiProposals[item.id].status}" diusulkan berdasarkan isi berkas.`}
                            </p>
                            {aiProposals[item.id].catatanRtlRekomendasi && (
                              <button
                                type="button"
                                onClick={() => {
                                  const nextNote = aiProposals[item.id].catatanRtlRekomendasi;
                                  onUpdateItemField(item.id, 'catatanRtl', nextNote);
                                  onToast?.(
                                    `Saran catatan RTL AI diterapkan ke ${item.code}`,
                                    'info'
                                  );
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white border border-brand-200 text-brand-900 font-semibold hover:bg-brand-100 transition cursor-pointer no-print"
                              >
                                <Sparkles className="w-2.5 h-2.5 shrink-0" />
                                Terapkan Saran Catatan RTL
                              </button>
                            )}
                          </div>
                        )}

                        {/* Synced Downstream Status Badges */}
                        <div className="space-y-1.5 pt-1 border-t border-slate-100">
                          {linkedRisk && riskMeta && (
                            <button
                              type="button"
                              onClick={() => onNavigateTab('manajemen-risiko')}
                              className="w-full text-left px-2 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 transition cursor-pointer flex items-center justify-between gap-1.5"
                            >
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-700 truncate">
                                <ShieldAlert className="w-3 h-3 text-amber-700 shrink-0" />
                                Risiko: {riskMeta.score} ({riskMeta.level})
                              </span>
                              <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            </button>
                          )}

                          {isFinding ? (
                            <button
                              type="button"
                              onClick={() => onNavigateTab('pengendalian-rtl')}
                              className="w-full text-left px-2 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 transition cursor-pointer flex items-center justify-between gap-1.5"
                            >
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-800 truncate">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                Masuk RTM &amp; Pengendalian RTL (ATL)
                              </span>
                              <ArrowRight className="w-3 h-3 text-rose-500 shrink-0" />
                            </button>
                          ) : isImprovement ? (
                            <button
                              type="button"
                              onClick={() => onNavigateTab('peningkatan-mutu')}
                              className="w-full text-left px-2 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 transition cursor-pointer flex items-center justify-between gap-1.5"
                            >
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-800 truncate">
                                <TrendingUp className="w-3 h-3 shrink-0" />
                                Masuk RTM &amp; Peningkatan Mutu
                              </span>
                              <ArrowRight className="w-3 h-3 text-emerald-600 shrink-0" />
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onNavigateTab('rtm')}
                              className="w-full text-left px-2 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition cursor-pointer flex items-center justify-between gap-1.5"
                            >
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-600 truncate">
                                <CheckCircle2 className="w-3 h-3 text-brand-700 shrink-0" />
                                Tersinkron ke RTM
                              </span>
                              <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Catatan Temuan & RTL */}
                      <td className="py-3.5 px-3">
                        <EditableTextarea
                          rows={4}
                          ariaLabel={`Catatan dan RTL Audit ${item.code}`}
                          value={item.catatanRtl}
                          placeholder="Catat temuan lapangan, akar masalah, rekomendasi risiko, & Rencana Tindak Lanjut (RTL)..."
                          onCommit={(val) =>
                            onUpdateItemField(item.id, 'catatanRtl', val)
                          }
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
