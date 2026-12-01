import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FileCheck2,
  FileText,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import {
  IMPACT_LABELS,
  LIKELIHOOD_LABELS,
  RISK_CATEGORY_OPTIONS,
  RISK_DOCUMENT_IDENTITY,
  RISK_GOVERNANCE_ROWS,
  RISK_LEVEL_RANGES,
  RISK_SIGNATORIES,
  SPT_TERDAMPAK_OPTIONS,
  STATUS_MITIGASI_OPTIONS,
  getRiskScoreMeta,
} from '../data/riskManagement';
import {
  extractEvidenceFileName,
  isUploadedEvidenceUrl,
} from '../lib/evidenceUpload';
import {
  AuditItem,
  AuditSession,
  InstrumentConfig,
  RiskItem,
  RiskLevel,
  WorkspaceTab,
} from '../types';
import { RiskHeatmapRecharts, RiskMatrixCoord } from './RiskHeatmapRecharts';

const InlineInput: React.FC<{
  value: string;
  placeholder?: string;
  type?: 'text' | 'date';
  maxLength?: number;
  disabled?: boolean;
  ariaLabel: string;
  onCommit: (nextVal: string) => void;
}> = ({
  value,
  placeholder,
  type = 'text',
  maxLength = 200,
  disabled = false,
  ariaLabel,
  onCommit,
}) => {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <input
      type={type}
      maxLength={maxLength}
      disabled={disabled}
      aria-label={ariaLabel}
      value={draft}
      placeholder={placeholder}
      onChange={(e) => {
        setDraft(e.target.value);
        if (type === 'date') {
          onCommit(e.target.value);
        }
      }}
      onBlur={() => {
        if (!disabled && draft !== value) {
          onCommit(draft);
        }
      }}
      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-brand-700 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
    />
  );
};

const InlineTextarea: React.FC<{
  value: string;
  placeholder: string;
  ariaLabel: string;
  maxLength?: number;
  rows?: number;
  disabled?: boolean;
  onCommit: (nextVal: string) => void;
}> = ({
  value,
  placeholder,
  ariaLabel,
  maxLength = 1000,
  rows = 3,
  disabled = false,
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
      disabled={disabled}
      aria-label={ariaLabel}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (!disabled && draft !== value) {
          onCommit(draft);
        }
      }}
      placeholder={placeholder}
      className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-800 leading-relaxed focus:border-brand-700 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
    />
  );
};

export type EditableRiskTextField =
  | 'indikatorTerkait'
  | 'kategoriRisiko'
  | 'sptTerdampak'
  | 'unitKerja'
  | 'riskOwner'
  | 'pernyataanRisiko'
  | 'penyebabRisiko'
  | 'dampakRisiko'
  | 'pengendalianEksisting'
  | 'rencanaMitigasi'
  | 'pic'
  | 'targetWaktu'
  | 'statusMitigasi';

interface RiskManagementViewProps {
  config: InstrumentConfig;
  session: AuditSession;
  riskItems: RiskItem[];
  allRiskItems: RiskItem[];
  auditItems: AuditItem[];
  totalCycleItemsCount?: number;
  isOperatorLpm?: boolean;
  lockedDivision?: string | null;
  onOpenAddRiskModal: () => void;
  onNavigateTab?: (tab: WorkspaceTab) => void;
  onUpdateRiskField: (
    riskId: string,
    field: EditableRiskTextField,
    value: string
  ) => void;
  onUpdateRiskScale: (
    riskId: string,
    field: 'kemungkinan' | 'dampak' | 'kemungkinanResidual' | 'dampakResidual',
    value: number
  ) => void;
  onDeleteCustomRisk: (item: RiskItem) => void;
}

export const RiskManagementView: React.FC<RiskManagementViewProps> = ({
  config,
  session,
  riskItems,
  auditItems,
  totalCycleItemsCount,
  isOperatorLpm = true,
  lockedDivision = null,
  onOpenAddRiskModal,
  onNavigateTab,
  onUpdateRiskField,
  onUpdateRiskScale,
  onDeleteCustomRisk,
}) => {
  const totalCycleCount = totalCycleItemsCount ?? auditItems.length;
  const [levelFilter, setLevelFilter] = useState<'ALL' | RiskLevel>('ALL');
  const [selectedCoord, setSelectedCoord] = useState<RiskMatrixCoord | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [expandedRiskId, setExpandedRiskId] = useState<string | null>(null);
  const [showGovernanceDrawer, setShowGovernanceDrawer] = useState(false);

  const auditByCode = useMemo(() => {
    const map = new Map<string, AuditItem>();
    for (const ai of auditItems) {
      map.set(ai.code, ai);
    }
    return map;
  }, [auditItems]);

  const metrics = useMemo(() => {
    let ekstrem = 0;
    let tinggi = 0;
    let sedang = 0;
    let rendah = 0;
    let terkendali = 0;
    let dalamMitigasi = 0;
    let belum = 0;

    for (const r of riskItems) {
      const { level } = getRiskScoreMeta(r.kemungkinan, r.dampak);
      if (level === 'Ekstrem') ekstrem += 1;
      else if (level === 'Tinggi') tinggi += 1;
      else if (level === 'Sedang') sedang += 1;
      else rendah += 1;

      if (r.statusMitigasi === 'Terkendali') terkendali += 1;
      else if (r.statusMitigasi === 'Dalam Mitigasi') dalamMitigasi += 1;
      else belum += 1;
    }

    const total = riskItems.length;
    const controlledPct = total > 0 ? Math.round((terkendali / total) * 100) : 0;

    return {
      total,
      ekstrem,
      tinggi,
      sedang,
      rendah,
      highPriority: ekstrem + tinggi,
      terkendali,
      dalamMitigasi,
      belum,
      controlledPct,
    };
  }, [riskItems]);

  const uniqueCategories = useMemo(() => {
    const set = new Set<string>(RISK_CATEGORY_OPTIONS);
    for (const r of riskItems) {
      if (r.kategoriRisiko?.trim()) set.add(r.kategoriRisiko.trim());
    }
    return Array.from(set);
  }, [riskItems]);

  const uniqueSptOptions = useMemo(() => {
    const set = new Set<string>(SPT_TERDAMPAK_OPTIONS);
    for (const r of riskItems) {
      if (r.sptTerdampak?.trim()) set.add(r.sptTerdampak.trim());
    }
    return Array.from(set);
  }, [riskItems]);

  const uniqueUnits = useMemo(() => {
    const set = new Set<string>(RISK_GOVERNANCE_ROWS.map((g) => g.unitKerja));
    for (const r of riskItems) {
      if (r.unitKerja) set.add(r.unitKerja);
    }
    return Array.from(set);
  }, [riskItems]);

  const filteredRisks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return riskItems.filter((item) => {
      const { level } = getRiskScoreMeta(item.kemungkinan, item.dampak);
      if (levelFilter !== 'ALL' && level !== levelFilter) return false;
      if (selectedCoord) {
        const dMatch =
          Math.min(5, Math.max(1, Math.round(item.dampak || 1))) ===
          selectedCoord.d;
        const kMatch =
          Math.min(5, Math.max(1, Math.round(item.kemungkinan || 1))) ===
          selectedCoord.k;
        if (!dMatch || !kMatch) return false;
      }
      if (
        categoryFilter !== 'ALL' &&
        (item.kategoriRisiko || '1. Risiko Akademik') !== categoryFilter
      ) {
        return false;
      }
      if (statusFilter !== 'ALL' && item.statusMitigasi !== statusFilter) return false;
      if (q) {
        const hay = [
          item.kodeRisiko,
          item.indikatorTerkait,
          item.kategoriRisiko || '',
          item.sptTerdampak || '',
          item.unitKerja,
          item.riskOwner,
          item.pernyataanRisiko,
          item.penyebabRisiko,
          item.dampakRisiko,
          item.pengendalianEksisting || '',
          item.rencanaMitigasi,
          item.pic,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    riskItems,
    levelFilter,
    selectedCoord,
    categoryFilter,
    statusFilter,
    searchQuery,
  ]);

  return (
    <div className="space-y-5">
      {/* 1. Header Ringkas Manajemen Risiko */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-brand-700">
            {RISK_DOCUMENT_IDENTITY.institusi} · {config.shortLabel}
            {lockedDivision ? ` · Bagian: ${lockedDivision}` : ''}
          </div>
          <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 font-display">
            Manajemen Risiko — {config.shortLabel}
          </h2>
          <p className="text-xs text-slate-600 tabular-nums">
            Siklus <strong>{session.tahunAkademik}</strong> · Tersinkron dengan{' '}
            <strong className="text-brand-800">
              {lockedDivision
                ? `${auditItems.length} indikator milik ${lockedDivision}`
                : `${auditItems.length} dari ${totalCycleCount} indikator terpilih`}
            </strong>{' '}
            · No. {RISK_DOCUMENT_IDENTITY.nomorDokumen}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 no-print">
          <button
            type="button"
            onClick={() => setShowGovernanceDrawer((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
          >
            <FileText className="w-3.5 h-3.5 text-slate-500" />
            {showGovernanceDrawer ? 'Tutup Info Dokumen' : 'Info Dokumen & Tata Kelola'}
          </button>

          {isOperatorLpm && onNavigateTab && (
            <button
              type="button"
              onClick={() => onNavigateTab('siklus')}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Atur Indikator Siklus ({auditItems.length})
            </button>
          )}

          {isOperatorLpm && (
            <button
              type="button"
              onClick={onOpenAddRiskModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4 text-gold-400" />
              Tambah Risiko
            </button>
          )}
        </div>
      </section>

      {/* 2. KPI Strip Ringkas */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">
              Total Risiko Siklus Aktif
            </span>
            <ShieldAlert className="w-4 h-4 text-brand-700" />
          </div>
          <div className="mt-2.5">
            <div className="text-3xl font-extrabold font-mono text-slate-900 tabular-nums">
              {metrics.total}
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Sesuai indikator terpilih pada siklus ini
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-rose-700">
              Prioritas Tinggi &amp; Ekstrem
            </span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <div className="mt-2.5">
            <div className="text-3xl font-extrabold font-mono text-rose-700 tabular-nums">
              {metrics.highPriority}
            </div>
            <p className="text-xs text-slate-600 mt-1 tabular-nums">
              Tinggi (15–19): <strong>{metrics.tinggi}</strong> · Ekstrem (20–25):{' '}
              <strong>{metrics.ekstrem}</strong>
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-amber-700">
              Risiko Sedang &amp; Rendah
            </span>
            <ShieldCheck className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2.5">
            <div className="text-3xl font-extrabold font-mono text-amber-700 tabular-nums">
              {metrics.sedang + metrics.rendah}
            </div>
            <p className="text-xs text-slate-600 mt-1 tabular-nums">
              Sedang (8–14): <strong>{metrics.sedang}</strong> · Rendah (1–7):{' '}
              <strong>{metrics.rendah}</strong>
            </p>
          </div>
        </div>

        <div className="bg-brand-900 text-white rounded-2xl border border-brand-800 p-4 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-gold-400">
              Tingkat Pengendalian
            </span>
            <CheckCircle2 className="w-4 h-4 text-gold-400" />
          </div>
          <div className="mt-2.5 space-y-1.5">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-extrabold font-mono tabular-nums">
                {metrics.controlledPct}%
              </span>
              <span className="text-xs text-emerald-200 font-mono tabular-nums">
                {metrics.terkendali}/{metrics.total} terkendali
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-gold-400 transition-all"
                style={{ width: `${metrics.controlledPct}%` }}
              />
            </div>
            <p className="text-[11px] text-emerald-100/85 tabular-nums">
              Mitigasi: {metrics.dalamMitigasi} · Belum: {metrics.belum}
            </p>
          </div>
        </div>
      </section>

      {/* 3. Visualisasi Heatmap Risiko Sederhana (Recharts) */}
      <RiskHeatmapRecharts
        activeConfig={config}
        cycleLabel={session.tahunAkademik}
        riskItems={riskItems}
        selectedLevel={levelFilter}
        selectedCoord={selectedCoord}
        onSelectLevel={setLevelFilter}
        onSelectCoord={setSelectedCoord}
      />

      {/* 4. Daftar Register Risiko Ringkas (Inline Quick-Edit + Expandable Detail) */}
      <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2 border-b border-slate-200 pb-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-display">
              Daftar Register Risiko — {config.shortLabel}
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Ubah skor D/K atau status langsung pada baris tabel, lalu klik <strong>Detail</strong> untuk mengedit akar penyebab, pengendalian berjalan, dan rencana mitigasi.
            </p>
          </div>
          <div className="text-xs font-mono font-semibold text-slate-600 tabular-nums shrink-0">
            Menampilkan {filteredRisks.length} dari {riskItems.length} risiko
          </div>
        </div>

        {/* Filter Bar */}
        <div className="flex flex-col gap-2.5 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', 'Ekstrem', 'Tinggi', 'Sedang', 'Rendah'] as const).map((lvl) => {
              const active = levelFilter === lvl && selectedCoord === null;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    setSelectedCoord(null);
                    setLevelFilter(lvl);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-brand-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {lvl === 'ALL'
                    ? `Semua (${metrics.total})`
                    : `${lvl} (${RISK_LEVEL_RANGES[lvl].rangeLabel.replace('D × K ', '')})`}
                </button>
              );
            })}
            {selectedCoord && (
              <button
                type="button"
                onClick={() => setSelectedCoord(null)}
                className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-amber-100 text-amber-900 border border-amber-300 cursor-pointer whitespace-nowrap shrink-0"
              >
                Sel D={selectedCoord.d}, K={selectedCoord.k} ×
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Filter kategori risiko"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-brand-700"
            >
              <option value="ALL">Semua Kategori</option>
              {uniqueCategories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter status mitigasi"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-xl border border-slate-300 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:border-brand-700"
            >
              <option value="ALL">Semua Status</option>
              {STATUS_MITIGASI_OPTIONS.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <div className="relative flex-1 min-w-[220px] sm:max-w-xs">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari indikator, risiko, atau PIC..."
                className="w-full rounded-xl border border-slate-300 bg-white pl-8 pr-3 py-2 text-xs focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>
        </div>

        {/* Compact Risk Table */}
        <div className="overflow-x-auto table-container rounded-xl border border-slate-200">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-slate-100 border-b border-slate-800 text-[11px] font-semibold">
                <th className="py-3 px-3 w-44">Kode &amp; Indikator</th>
                <th className="py-3 px-3 min-w-[280px]">Pernyataan Risiko &amp; Unit</th>
                <th className="py-3 px-3 w-44">Inheren (D × K)</th>
                <th className="py-3 px-3 w-32">Residual</th>
                <th className="py-3 px-3 w-48">Status &amp; PIC</th>
                <th className="py-3 px-3 w-28 text-right no-print">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredRisks.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 px-4 text-center text-slate-500">
                    {riskItems.length === 0 ? (
                      <div className="max-w-md mx-auto space-y-3">
                        <p className="text-xs font-medium text-slate-700">
                          {lockedDivision
                            ? `Belum ada register risiko untuk ${lockedDivision} pada siklus ${session.tahunAkademik}.`
                            : `Belum ada indikator yang dipilih pada siklus ${session.tahunAkademik}. Manajemen Risiko hanya menampilkan risiko dari indikator yang dicentang pada menu Siklus.`}
                        </p>
                        {isOperatorLpm && onNavigateTab && (
                          <button
                            type="button"
                            onClick={() => onNavigateTab('siklus')}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold cursor-pointer"
                          >
                            Pilih Indikator di Tab Siklus
                            <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
                          </button>
                        )}
                      </div>
                    ) : (
                      'Tidak ada item risiko yang sesuai dengan filter saat ini.'
                    )}
                  </td>
                </tr>
              ) : (
                filteredRisks.map((item) => {
                  const inherent = getRiskScoreMeta(item.kemungkinan, item.dampak);
                  const residual = getRiskScoreMeta(
                    item.kemungkinanResidual,
                    item.dampakResidual
                  );
                  const isExpanded = expandedRiskId === item.id;
                  const linkedAudit = item.indikatorTerkait
                    ? auditByCode.get(item.indikatorTerkait)
                    : undefined;
                  const linkedEv = linkedAudit?.evidenceLink.trim() || '';
                  const hasLinkedEv = isUploadedEvidenceUrl(linkedEv);

                  return (
                    <React.Fragment key={item.id}>
                      <tr className="align-top hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-3 space-y-1">
                          <div className="font-mono font-bold text-slate-900 tabular-nums">
                            {item.kodeRisiko}
                          </div>
                          <div className="text-[11px] font-mono font-semibold text-brand-800">
                            {item.indikatorTerkait || 'Umum / Renop'}
                          </div>
                          <div className="text-[11px] text-slate-500 leading-snug">
                            {item.kategoriRisiko || '1. Risiko Akademik'}
                          </div>
                        </td>

                        <td className="py-3 px-3 space-y-1.5">
                          <p className="text-xs font-medium text-slate-900 leading-relaxed line-clamp-2">
                            {item.pernyataanRisiko}
                          </p>
                          <div className="text-[11px] text-slate-500">
                            {item.unitKerja} · {item.riskOwner}
                          </div>
                          {linkedAudit && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                              <span
                                className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold ${
                                  linkedAudit.status === 'Tidak mencapai target'
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : linkedAudit.status
                                      ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      : 'bg-slate-100 text-slate-600 border-slate-200'
                                }`}
                              >
                                Audit: {linkedAudit.status || 'Belum Diisi'}
                              </span>
                              {hasLinkedEv && (
                                <a
                                  href={linkedEv}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  title={extractEvidenceFileName(linkedEv)}
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700 hover:underline"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  Berkas Eviden
                                </a>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-3 space-y-1.5">
                          <div
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold font-mono tabular-nums ${inherent.badgeClass}`}
                          >
                            <span>D×K={inherent.score}</span>
                            <span>·</span>
                            <span>{inherent.level}</span>
                          </div>
                          <div className="flex items-center gap-1.5 no-print">
                            <select
                              aria-label={`Dampak ${item.kodeRisiko}`}
                              disabled={!isOperatorLpm}
                              value={item.dampak}
                              onChange={(e) =>
                                onUpdateRiskScale(
                                  item.id,
                                  'dampak',
                                  Number(e.target.value)
                                )
                              }
                              className="rounded-md border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-mono text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                              title="Nilai Dampak (1-5)"
                            >
                              {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>
                                  D={n}
                                </option>
                              ))}
                            </select>
                            <select
                              aria-label={`Kemungkinan ${item.kodeRisiko}`}
                              disabled={!isOperatorLpm}
                              value={item.kemungkinan}
                              onChange={(e) =>
                                onUpdateRiskScale(
                                  item.id,
                                  'kemungkinan',
                                  Number(e.target.value)
                                )
                              }
                              className="rounded-md border border-slate-300 bg-white px-1.5 py-1 text-[11px] font-mono text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                              title="Nilai Kemungkinan (1-5)"
                            >
                              {[1, 2, 3, 4, 5].map((n) => (
                                <option key={n} value={n}>
                                  K={n}
                                </option>
                              ))}
                            </select>
                          </div>
                        </td>

                        <td className="py-3 px-3">
                          <div
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold font-mono tabular-nums ${residual.badgeClass}`}
                          >
                            <span>{residual.score}</span>
                            <span>·</span>
                            <span>{residual.level}</span>
                          </div>
                          <div className="text-[10px] font-mono text-slate-500 mt-1 tabular-nums">
                            D={item.dampakResidual} × K={item.kemungkinanResidual}
                          </div>
                        </td>

                        <td className="py-3 px-3 space-y-1.5">
                          <select
                            aria-label={`Status mitigasi ${item.kodeRisiko}`}
                            value={item.statusMitigasi}
                            onChange={(e) =>
                              onUpdateRiskField(
                                item.id,
                                'statusMitigasi',
                                e.target.value
                              )
                            }
                            className={`w-full rounded-lg border px-2 py-1 text-[11px] font-semibold focus:outline-none ${
                              item.statusMitigasi === 'Terkendali'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                : item.statusMitigasi === 'Dalam Mitigasi'
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : 'bg-rose-50 text-rose-800 border-rose-300'
                            }`}
                          >
                            {STATUS_MITIGASI_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                          <div className="text-[11px] text-slate-600 truncate">
                            {item.pic} · {item.targetWaktu || '2027-02-28'}
                          </div>
                        </td>

                        <td className="py-3 px-3 text-right no-print">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedRiskId(isExpanded ? null : item.id)
                              }
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition cursor-pointer whitespace-nowrap ${
                                isExpanded
                                  ? 'bg-brand-900 text-white'
                                  : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                              }`}
                            >
                              {isExpanded ? 'Tutup' : 'Detail'}
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5" />
                              )}
                            </button>
                            {isOperatorLpm && item.isCustom && (
                              <button
                                type="button"
                                onClick={() => onDeleteCustomRisk(item)}
                                title="Hapus risiko tambahan"
                                className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr className="bg-slate-50/80">
                          <td colSpan={6} className="p-4 sm:p-5 border-t border-slate-200">
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                              {/* Kolom 1: Identifikasi & Standar */}
                              <div className="space-y-2.5">
                                <div className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1">
                                  1. Identifikasi &amp; Standar Terdampak
                                </div>
                                <div>
                                  <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                    Kategori Risiko
                                  </span>
                                  <select
                                    aria-label={`Kategori risiko ${item.kodeRisiko}`}
                                    disabled={!isOperatorLpm}
                                    value={item.kategoriRisiko || '1. Risiko Akademik'}
                                    onChange={(e) =>
                                      onUpdateRiskField(
                                        item.id,
                                        'kategoriRisiko',
                                        e.target.value
                                      )
                                    }
                                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                                  >
                                    {uniqueCategories.map((cat) => (
                                      <option key={cat} value={cat}>
                                        {cat}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                    SPT Terdampak
                                  </span>
                                  <select
                                    aria-label={`SPT terdampak ${item.kodeRisiko}`}
                                    disabled={!isOperatorLpm}
                                    value={
                                      item.sptTerdampak ||
                                      'Standar Tata Pamong & Penjaminan Mutu'
                                    }
                                    onChange={(e) =>
                                      onUpdateRiskField(
                                        item.id,
                                        'sptTerdampak',
                                        e.target.value
                                      )
                                    }
                                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                                  >
                                    {uniqueSptOptions.map((spt) => (
                                      <option key={spt} value={spt}>
                                        {spt}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <div>
                                  <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                    Indikator AMI Terkait
                                  </span>
                                  <select
                                    aria-label={`Indikator terkait ${item.kodeRisiko}`}
                                    disabled={!isOperatorLpm}
                                    value={item.indikatorTerkait}
                                    onChange={(e) =>
                                      onUpdateRiskField(
                                        item.id,
                                        'indikatorTerkait',
                                        e.target.value
                                      )
                                    }
                                    className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                                  >
                                    <option value="">Umum / Sasaran Renop</option>
                                    {auditItems.map((ai) => (
                                      <option key={ai.id} value={ai.code}>
                                        {ai.code} — {ai.indikatorJudul.slice(0, 42)}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                {linkedAudit && (
                                  <div className="rounded-lg border border-slate-200 bg-white p-2.5 space-y-1 text-[11px]">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="font-bold text-slate-800">
                                        Sinkronisasi Hasil Audit
                                      </span>
                                      {onNavigateTab && (
                                        <button
                                          type="button"
                                          onClick={() => onNavigateTab('audit')}
                                          className="text-[10px] font-semibold text-brand-800 hover:underline cursor-pointer"
                                        >
                                          Buka Menu Audit
                                        </button>
                                      )}
                                    </div>
                                    <div className="text-slate-600">
                                      <span className="font-semibold">Realisasi:</span>{' '}
                                      {linkedAudit.realisasi || '-'}
                                    </div>
                                    {hasLinkedEv && (
                                      <a
                                        href={linkedEv}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:underline"
                                      >
                                        <ExternalLink className="w-3 h-3" />
                                        Buka Berkas Eviden ({extractEvidenceFileName(linkedEv)})
                                      </a>
                                    )}
                                  </div>
                                )}
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                                  <div>
                                    <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                      Unit Kerja
                                    </span>
                                    <select
                                      aria-label={`Unit kerja ${item.kodeRisiko}`}
                                      disabled={!isOperatorLpm}
                                      value={item.unitKerja}
                                      onChange={(e) => {
                                        const nextUnit = e.target.value;
                                        const gov = RISK_GOVERNANCE_ROWS.find(
                                          (g) => g.unitKerja === nextUnit
                                        );
                                        onUpdateRiskField(item.id, 'unitKerja', nextUnit);
                                        if (gov) {
                                          onUpdateRiskField(
                                            item.id,
                                            'riskOwner',
                                            gov.pejabatPic
                                          );
                                        }
                                      }}
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                                    >
                                      {uniqueUnits.map((u) => (
                                        <option key={u} value={u}>
                                          {u}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div>
                                    <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                      Risk Owner
                                    </span>
                                    <InlineInput
                                      ariaLabel={`Risk owner ${item.kodeRisiko}`}
                                      disabled={!isOperatorLpm}
                                      value={item.riskOwner}
                                      maxLength={150}
                                      onCommit={(val) =>
                                        onUpdateRiskField(
                                          item.id,
                                          'riskOwner',
                                          val.trim() || item.riskOwner
                                        )
                                      }
                                    />
                                  </div>
                                </div>
                              </div>

                              {/* Kolom 2: Uraian, Akar Penyebab & Dampak */}
                              <div className="space-y-2.5">
                                <div className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1">
                                  2. Uraian, Sumber Penyebab &amp; Dampak
                                </div>
                                <div>
                                  <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                    Uraian / Pernyataan Risiko
                                  </span>
                                  <InlineTextarea
                                    rows={2}
                                    maxLength={1000}
                                    disabled={!isOperatorLpm}
                                    ariaLabel={`Pernyataan risiko ${item.kodeRisiko}`}
                                    value={item.pernyataanRisiko}
                                    placeholder="Uraikan peristiwa risiko..."
                                    onCommit={(val) =>
                                      onUpdateRiskField(
                                        item.id,
                                        'pernyataanRisiko',
                                        val.trim() || item.pernyataanRisiko
                                      )
                                    }
                                  />
                                </div>
                                <div>
                                  <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                    Sumber / Akar Penyebab
                                  </span>
                                  <InlineTextarea
                                    rows={2}
                                    maxLength={1000}
                                    ariaLabel={`Penyebab risiko ${item.kodeRisiko}`}
                                    value={item.penyebabRisiko}
                                    placeholder="Akar penyebab..."
                                    onCommit={(val) =>
                                      onUpdateRiskField(item.id, 'penyebabRisiko', val)
                                    }
                                  />
                                </div>
                                <div>
                                  <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                    Dampak Risiko
                                  </span>
                                  <InlineTextarea
                                    rows={2}
                                    maxLength={1000}
                                    ariaLabel={`Dampak risiko ${item.kodeRisiko}`}
                                    value={item.dampakRisiko}
                                    placeholder="Dampak terhadap mutu / layanan..."
                                    onCommit={(val) =>
                                      onUpdateRiskField(item.id, 'dampakRisiko', val)
                                    }
                                  />
                                </div>
                              </div>

                              {/* Kolom 3: Pengendalian, Mitigasi & Residual */}
                              <div className="space-y-2.5">
                                <div className="text-xs font-bold text-slate-900 border-b border-slate-200 pb-1">
                                  3. Pengendalian, Mitigasi &amp; Residual
                                </div>
                                <div>
                                  <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                    Pengendalian Berjalan
                                  </span>
                                  <InlineTextarea
                                    rows={2}
                                    maxLength={2000}
                                    ariaLabel={`Pengendalian berjalan ${item.kodeRisiko}`}
                                    value={item.pengendalianEksisting || ''}
                                    placeholder="Prosedur pengendalian yang berjalan..."
                                    onCommit={(val) =>
                                      onUpdateRiskField(
                                        item.id,
                                        'pengendalianEksisting',
                                        val
                                      )
                                    }
                                  />
                                </div>
                                <div>
                                  <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                    Rencana Mitigasi (RTL / ATL)
                                  </span>
                                  <InlineTextarea
                                    rows={2}
                                    maxLength={2000}
                                    ariaLabel={`Rencana mitigasi ${item.kodeRisiko}`}
                                    value={item.rencanaMitigasi}
                                    placeholder="Langkah mitigasi lanjutan..."
                                    onCommit={(val) =>
                                      onUpdateRiskField(item.id, 'rencanaMitigasi', val)
                                    }
                                  />
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                      D Residual
                                    </span>
                                    <select
                                      aria-label={`Dampak residual ${item.kodeRisiko}`}
                                      disabled={!isOperatorLpm}
                                      value={item.dampakResidual}
                                      onChange={(e) =>
                                        onUpdateRiskScale(
                                          item.id,
                                          'dampakResidual',
                                          Number(e.target.value)
                                        )
                                      }
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                                    >
                                      {[1, 2, 3, 4, 5].map((n) => (
                                        <option key={n} value={n}>
                                          {IMPACT_LABELS[n]}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                  <div>
                                    <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                      K Residual
                                    </span>
                                    <select
                                      aria-label={`Kemungkinan residual ${item.kodeRisiko}`}
                                      disabled={!isOperatorLpm}
                                      value={item.kemungkinanResidual}
                                      onChange={(e) =>
                                        onUpdateRiskScale(
                                          item.id,
                                          'kemungkinanResidual',
                                          Number(e.target.value)
                                        )
                                      }
                                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                                    >
                                      {[1, 2, 3, 4, 5].map((n) => (
                                        <option key={n} value={n}>
                                          {LIKELIHOOD_LABELS[n]}
                                        </option>
                                      ))}
                                    </select>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                      PIC Pelaksana
                                    </span>
                                    <InlineInput
                                      ariaLabel={`PIC risiko ${item.kodeRisiko}`}
                                      disabled={!isOperatorLpm}
                                      value={item.pic}
                                      maxLength={200}
                                      onCommit={(val) =>
                                        onUpdateRiskField(item.id, 'pic', val)
                                      }
                                    />
                                  </div>
                                  <div>
                                    <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                                      Target Waktu
                                    </span>
                                    <InlineInput
                                      type="date"
                                      ariaLabel={`Target waktu risiko ${item.kodeRisiko}`}
                                      value={item.targetWaktu || '2027-02-28'}
                                      maxLength={30}
                                      onCommit={(val) =>
                                        onUpdateRiskField(item.id, 'targetWaktu', val)
                                      }
                                    />
                                  </div>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* 5. Identitas Dokumen, Tata Kelola & Lembar Pengesahan (Buka sesuai kebutuhan / Cetak) */}
      <div className={showGovernanceDrawer ? 'space-y-5' : 'hidden print:block space-y-5'}>
        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
          <div className="border-b border-slate-200 pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-display">
                Identitas Dokumen &amp; Acuan Manajemen Risiko
              </h3>
              <p className="text-xs text-slate-500">
                {RISK_DOCUMENT_IDENTITY.dokumenInduk} · {RISK_DOCUMENT_IDENTITY.acuanOperasional}
              </p>
            </div>
            {onNavigateTab && (
              <div className="flex items-center gap-2 no-print">
                <button
                  type="button"
                  onClick={() => onNavigateTab('rtm')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Tinjau di RTM
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigateTab('pengendalian-rtl')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-900 hover:bg-brand-800 text-xs font-semibold text-white cursor-pointer"
                >
                  Eksekusi RTL / ATL
                  <ArrowRight className="w-3.5 h-3.5 text-gold-400" />
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="font-bold text-slate-900">01. Identifikasi Risiko</div>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Memetakan kategori risiko, SPT terdampak, akar penyebab, serta dampak pada mutu dan layanan.
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="font-bold text-slate-900">02. Analisis D × K</div>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Mengukur besaran risiko: Rendah (1–7), Sedang (8–14), Tinggi (15–19), dan Ekstrem (20–25).
              </p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
              <div className="font-bold text-slate-900">03. Pengendalian RTL/ATL</div>
              <p className="text-slate-600 mt-1 leading-relaxed">
                Menghubungkan risiko prioritas ke tindak lanjut RTM/ATL untuk menurunkan skor residual.
              </p>
            </div>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden print-break-inside-avoid">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70 flex items-center gap-2.5">
            <Users className="w-4 h-4 text-brand-800 shrink-0" />
            <div>
              <h3 className="text-sm font-bold text-slate-900 font-display">
                Struktur Tata Kelola &amp; Penanggung Jawab Risiko (Risk Governance)
              </h3>
              <p className="text-xs text-slate-500">
                Dokumen Resmi No. {RISK_DOCUMENT_IDENTITY.nomorDokumen} · Tanggal Penetapan: {RISK_DOCUMENT_IDENTITY.tanggalPenetapan}
              </p>
            </div>
          </div>

          <div className="overflow-x-auto table-container">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-100 text-slate-700 border-b border-slate-200 text-[11px] font-bold">
                  <th className="py-2.5 px-4">Unit Kerja</th>
                  <th className="py-2.5 px-4">Ruang Lingkup</th>
                  <th className="py-2.5 px-4">Peran</th>
                  <th className="py-2.5 px-4">Pejabat PIC</th>
                  <th className="py-2.5 px-4">Tupoksi Pengendalian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {RISK_GOVERNANCE_ROWS.map((row) => (
                  <tr key={row.unitKerja} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-bold text-slate-900">
                      {row.unitKerja}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      {row.ruangLingkupRenop}
                    </td>
                    <td className="py-2.5 px-4 font-semibold text-brand-900 whitespace-nowrap">
                      {row.peranManajemenRisiko}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-slate-800">
                      {row.pejabatPic}
                    </td>
                    <td className="py-2.5 px-4 text-slate-600">
                      {row.tupoksiPengendalian}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 print-break-inside-avoid">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-3">
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-brand-800 shrink-0" />
              <h3 className="text-sm font-bold text-slate-900 font-display uppercase tracking-wide">
                Lembar Pengesahan Dokumen Manajemen Risiko
              </h3>
            </div>
            <span className="text-xs font-medium text-slate-600">
              Cianjur, {RISK_DOCUMENT_IDENTITY.tanggalPenetapan}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 pt-1">
            {RISK_SIGNATORIES.map((sig) => (
              <div
                key={sig.roleLabel}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 text-center space-y-2.5"
              >
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-brand-900">
                    {sig.roleLabel}
                  </div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    {sig.unitSubLabel}
                  </div>
                </div>
                <div className="h-12 flex items-center justify-center text-[11px] italic text-slate-400 border-b border-dashed border-slate-300">
                  ( tanda tangan digital / basah )
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-900">{sig.name}</div>
                  <div className="text-[11px] font-mono text-slate-600">
                    {sig.idLabel}
                  </div>
                  <div className="text-[11px] font-semibold text-emerald-800 mt-0.5">
                    {sig.statusLabel}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
