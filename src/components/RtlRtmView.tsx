import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import {
  KEPUTUSAN_RTM_META,
  OFFICIAL_SIGNATORIES,
  PJ_OPTIONS,
  STATUS_META,
  STATUS_RTL_OPTIONS,
  getDefaultPersentaseTargetAkhir,
  getEffectivePersentaseTargetAkhir,
  getRecommendedRtmDecision,
  resolveEffectivePj,
} from '../data/instruments';
import {
  extractEvidenceFileName,
  isUploadedEvidenceUrl,
} from '../lib/evidenceUpload';
import { PjSelect } from './PjSelect';
import {
  AuditItem,
  AuditSession,
  InstrumentConfig,
  KeputusanRtm,
  PencapaianTargetAkhir,
  StatusCapaian,
} from '../types';

type RtmFilterMode =
  | 'ALL'
  | 'CYCLE_MET'
  | 'CYCLE_NOT_MET'
  | 'RTM_TERCAPAI'
  | 'RTM_PEMENUHAN'
  | 'RTM_UNDECIDED';

interface InlineTextProps {
  value: string;
  placeholder?: string;
  type?: 'text' | 'date';
  ariaLabel?: string;
  onCommit: (nextVal: string) => void;
}

const InlineField: React.FC<InlineTextProps> = ({
  value,
  placeholder,
  type = 'text',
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
        if (draft !== value) {
          onCommit(draft);
        }
      }}
      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-700 focus:outline-none"
    />
  );
};

const InlineRtlArea: React.FC<{
  value: string;
  placeholder: string;
  ariaLabel: string;
  onCommit: (nextVal: string) => void;
}> = ({ value, placeholder, ariaLabel, onCommit }) => {
  const [draft, setDraft] = useState(value);

  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <textarea
      rows={3}
      maxLength={4000}
      aria-label={ariaLabel}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (draft !== value) {
          onCommit(draft);
        }
      }}
      placeholder={placeholder}
      className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-800 leading-relaxed focus:border-brand-700 focus:outline-none"
    />
  );
};

interface InlinePercentInputProps {
  effectiveValue: number;
  isManual: boolean;
  disabled?: boolean;
  ariaLabel: string;
  onCommit: (nextVal: number | null) => void;
}

const InlinePercentInput: React.FC<InlinePercentInputProps> = ({
  effectiveValue,
  isManual,
  disabled = false,
  ariaLabel,
  onCommit,
}) => {
  const [draft, setDraft] = useState(String(effectiveValue));

  useEffect(() => {
    setDraft(String(effectiveValue));
  }, [effectiveValue]);

  const commitDraft = () => {
    if (disabled) return;
    const trimmed = draft.trim();
    if (trimmed === '') {
      setDraft(String(effectiveValue));
      return;
    }
    const num = Number(trimmed);
    if (Number.isNaN(num)) {
      setDraft(String(effectiveValue));
      return;
    }
    const clamped = Math.min(100, Math.max(0, Math.round(num)));
    setDraft(String(clamped));
    if (!isManual || clamped !== effectiveValue) {
      onCommit(clamped);
    }
  };

  return (
    <div className="flex items-center gap-1.5">
      <div className="relative flex-1 max-w-[84px]">
        <input
          type="number"
          min={0}
          max={100}
          step={1}
          disabled={disabled}
          aria-label={ariaLabel}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commitDraft}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              (e.currentTarget as HTMLInputElement).blur();
            }
          }}
          className="w-full rounded-lg border border-slate-300 bg-white pl-2.5 pr-6 py-1.5 text-xs font-mono font-bold text-slate-900 tabular-nums focus:border-brand-700 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
        />
        <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-mono font-semibold text-slate-500 pointer-events-none">
          %
        </span>
      </div>
      {isManual && !disabled && (
        <button
          type="button"
          onClick={() => onCommit(null)}
          title="Kembalikan ke estimasi otomatis berdasarkan status"
          className="p-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-500 hover:text-slate-700 transition cursor-pointer no-print"
          aria-label="Reset persentase ke estimasi status"
        >
          <RotateCcw className="w-3 h-3" />
        </button>
      )}
    </div>
  );
};

interface RtlRtmViewProps {
  config: InstrumentConfig;
  items: AuditItem[];
  session: AuditSession;
  isSaving?: boolean;
  isOperatorLpm?: boolean;
  lockedDivision?: string | null;
  onUpdateRtlField: (
    itemId: string,
    field: 'catatanRtl' | 'pic' | 'targetWaktu' | 'statusRtl',
    value: string
  ) => void;
  onUpdatePersentaseTargetAkhir: (itemId: string, value: number | null) => void;
  onUpdateRtmDecision: (
    itemId: string,
    pencapaianTargetAkhir: PencapaianTargetAkhir,
    keputusanRtm: KeputusanRtm
  ) => void;
  onBulkApplyRtmRecommendations: (
    updates: Array<{
      id: string;
      persentaseTargetAkhir: number;
      pencapaianTargetAkhir: Exclude<PencapaianTargetAkhir, ''>;
      keputusanRtm: Exclude<KeputusanRtm, ''>;
    }>
  ) => Promise<void>;
}

export const RtlRtmView: React.FC<RtlRtmViewProps> = ({
  config,
  items,
  session,
  isSaving = false,
  isOperatorLpm = true,
  lockedDivision = null,
  onUpdateRtlField,
  onUpdatePersentaseTargetAkhir,
  onUpdateRtmDecision,
  onBulkApplyRtmRecommendations,
}) => {
  const [filterMode, setFilterMode] = useState<RtmFilterMode>('ALL');
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [pjFilter, setPjFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  const summary = useMemo(() => {
    let cycleMetCount = 0;
    let cycleNotMetCount = 0;
    let unfilledCount = 0;
    let pctSum = 0;
    let pctFullCount = 0;
    let tercapaiAkhirCount = 0;
    let dipertahankanCount = 0;
    let ditingkatkanCount = 0;
    let belumAkhirCount = 0;
    let undecidedCount = 0;

    for (const item of items) {
      if (item.status === 'Tidak mencapai target') {
        cycleNotMetCount += 1;
      } else if (item.status === '') {
        unfilledCount += 1;
      } else {
        cycleMetCount += 1;
      }

      const { value: pct } = getEffectivePersentaseTargetAkhir(item);
      pctSum += pct;
      if (pct >= 100) pctFullCount += 1;

      if (item.pencapaianTargetAkhir === 'TERCAPAI') {
        tercapaiAkhirCount += 1;
        if (item.keputusanRtm === 'DITINGKATKAN') {
          ditingkatkanCount += 1;
        } else {
          dipertahankanCount += 1;
        }
      } else if (item.pencapaianTargetAkhir === 'BELUM') {
        belumAkhirCount += 1;
      } else {
        undecidedCount += 1;
      }
    }

    const total = items.length;
    const avgPct = total > 0 ? Math.round(pctSum / total) : 0;

    return {
      total,
      cycleMetCount,
      cycleNotMetCount,
      unfilledCount,
      avgPct,
      pctFullCount,
      tercapaiAkhirCount,
      dipertahankanCount,
      ditingkatkanCount,
      belumAkhirCount,
      undecidedCount,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      const effectivePj = resolveEffectivePj(item);
      if (groupFilter !== 'ALL' && item.groupId !== groupFilter) return false;
      if (pjFilter !== 'ALL' && effectivePj !== pjFilter) return false;

      if (filterMode === 'CYCLE_MET') {
        if (item.status === '' || item.status === 'Tidak mencapai target') return false;
      } else if (filterMode === 'CYCLE_NOT_MET') {
        if (item.status !== 'Tidak mencapai target') return false;
      } else if (filterMode === 'RTM_TERCAPAI') {
        if (item.pencapaianTargetAkhir !== 'TERCAPAI') return false;
      } else if (filterMode === 'RTM_PEMENUHAN') {
        if (item.pencapaianTargetAkhir !== 'BELUM') return false;
      } else if (filterMode === 'RTM_UNDECIDED') {
        if (item.pencapaianTargetAkhir === 'TERCAPAI' || item.pencapaianTargetAkhir === 'BELUM') {
          return false;
        }
      }

      if (q) {
        const hay = [
          item.code,
          item.groupId,
          item.groupName,
          item.aspek,
          item.targetSiklus || '',
          item.targetUnggul,
          item.realisasi,
          item.catatanRtl,
          effectivePj,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, groupFilter, pjFilter, filterMode, searchQuery]);

  const undecidedItems = useMemo(
    () =>
      items.filter(
        (it) =>
          it.pencapaianTargetAkhir !== 'TERCAPAI' &&
          it.pencapaianTargetAkhir !== 'BELUM'
      ),
    [items]
  );

  const handleApplyAllRecommended = async () => {
    if (undecidedItems.length === 0) return;
    const payload = undecidedItems.map((item) => {
      const { value: pct } = getEffectivePersentaseTargetAkhir(item);
      const rec = getRecommendedRtmDecision(item);
      return {
        id: item.id,
        persentaseTargetAkhir: pct,
        pencapaianTargetAkhir: rec.pencapaian,
        keputusanRtm: rec.keputusan,
      };
    });
    await onBulkApplyRtmRecommendations(payload);
  };

  const formattedApprovalDate = (() => {
    if (!session.tanggalAudit) return '26 November 2026';
    const d = new Date(session.tanggalAudit);
    if (Number.isNaN(d.getTime())) return session.tanggalAudit;
    return new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(d);
  })();

  const filterTabs: Array<{ id: RtmFilterMode; label: string; count: number }> = [
    { id: 'ALL', label: 'Semua Indikator', count: summary.total },
    { id: 'CYCLE_MET', label: 'Tercapai Siklus / Standar', count: summary.cycleMetCount },
    { id: 'CYCLE_NOT_MET', label: 'Tidak Mencapai Target', count: summary.cycleNotMetCount },
    { id: 'RTM_TERCAPAI', label: 'Dipertahankan / Ditingkatkan', count: summary.tercapaiAkhirCount },
    { id: 'RTM_PEMENUHAN', label: 'Temuan Pemenuhan', count: summary.belumAkhirCount },
    { id: 'RTM_UNDECIDED', label: 'Belum Diputuskan', count: summary.undecidedCount },
  ];

  return (
    <div className="space-y-6">
      {/* Summary KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Indikator Siklus Aktif
          </div>
          <div className="text-2xl font-extrabold font-display text-slate-900 tabular-nums">
            {summary.total}
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            <strong className="text-emerald-700">{summary.cycleMetCount}</strong> tercapai siklus/standar ·{' '}
            <strong className="text-rose-700">{summary.cycleNotMetCount}</strong> belum tercapai
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Rata-rata Capaian Target Akhir
            </span>
            <span className="text-lg font-extrabold font-mono text-brand-900 tabular-nums">
              {summary.avgPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-brand-700 transition-all"
              style={{ width: `${summary.avgPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            <strong className="text-brand-900">{summary.pctFullCount}</strong> dari {summary.total} butir mencapai 100% Target Akhir (Unggul)
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Keputusan: Mencapai Target Akhir
          </div>
          <div className="text-2xl font-extrabold font-display text-emerald-800 tabular-nums">
            {summary.tercapaiAkhirCount}
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            <strong className="text-blue-700">{summary.dipertahankanCount}</strong> Dipertahankan ·{' '}
            <strong className="text-emerald-700">{summary.ditingkatkanCount}</strong> Ditingkatkan
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
            Keputusan: Temuan Pemenuhan
          </div>
          <div className="text-2xl font-extrabold font-display text-rose-800 tabular-nums">
            {summary.belumAkhirCount}
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            Dilanjutkan sebagai temuan ·{' '}
            <strong className="text-amber-700">{summary.undecidedCount}</strong> belum diputuskan
          </p>
        </div>
      </section>

      {/* Main RTM Sheet Section */}
      <section className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-brand-800">
                Rapat Tinjauan Manajemen (RTM) · {config.shortLabel}
              </span>
              <span className="text-slate-300">·</span>
              <span className="arabic-text text-base font-bold text-brand-800">
                مراجعة الإدارة وخطة التحسين المستمر
              </span>
            </div>
            <h2 className="text-lg font-bold text-slate-900 font-display mt-1">
              Evaluasi Ketercapaian Seluruh Indikator, Persentase Target Akhir &amp; Penetapan Langkah Lanjut RTM
            </h2>
            <p className="text-xs text-slate-500 mt-0.5 max-w-4xl">
              Menampilkan seluruh indikator siklus aktif (baik yang mencapai target siklus maupun belum), lengkap dengan persentase capaian terhadap <strong>Target Akhir (Unggul)</strong> dan penetapan tindak lanjut: <strong>Dipertahankan / Ditingkatkan</strong> jika mencapai target akhir, atau <strong>Temuan Tindak Lanjut Pemenuhan</strong> jika belum.
            </p>
          </div>

          {isOperatorLpm && undecidedItems.length > 0 && (
            <button
              type="button"
              disabled={isSaving}
              onClick={() => void handleApplyAllRecommended()}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50 whitespace-nowrap shrink-0 no-print"
            >
              <Sparkles className="w-3.5 h-3.5 text-gold-400" />
              Terapkan Rekomendasi RTM ({undecidedItems.length} Butir)
            </button>
          )}
        </div>

        {/* Filter Tabs & Search Controls */}
        <div className="space-y-3 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            {filterTabs.map((tab) => {
              const isActive = filterMode === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterMode(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-brand-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      isActive ? 'text-emerald-200' : 'text-slate-500'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div className="sm:col-span-2 relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                aria-label="Cari indikator di RTM"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode, indikator, target siklus, realisasi, atau PJ..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700"
              />
            </div>
            <div>
              <select
                aria-label="Filter Klaster atau Kriteria di RTM"
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700 font-medium text-slate-700"
              >
                <option value="ALL">Semua {config.groupLabelPlural}</option>
                {config.groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.code} · {g.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <select
                aria-label="Filter Penanggung Jawab (PJ) di RTM"
                disabled={Boolean(lockedDivision)}
                value={lockedDivision || pjFilter}
                onChange={(e) => setPjFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700 font-medium text-slate-700 disabled:bg-slate-100 disabled:text-slate-600"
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
        </div>

        {/* RTM Full Evaluation Table */}
        <div className="overflow-x-auto table-container">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3 font-bold w-28">Kode &amp; Unit</th>
                <th className="py-3 px-3 font-bold min-w-[235px]">
                  Indikator, Target Siklus &amp; Target Akhir
                </th>
                <th className="py-3 px-3 font-bold w-44">Ketercapaian Siklus</th>
                <th className="py-3 px-3 font-bold w-44">
                  % Ketercapaian Target Akhir
                </th>
                <th className="py-3 px-3 font-bold min-w-[250px]">
                  Keputusan RTM (Target Akhir &amp; Langkah Lanjut)
                </th>
                <th className="py-3 px-3 font-bold min-w-[220px]">
                  RTL / Strategi Peningkatan &amp; Akar Masalah
                </th>
                <th className="py-3 px-3 font-bold w-56">
                  PJ, Target Waktu &amp; Status RTL
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-10 px-4 text-center text-slate-500 bg-slate-50/50 font-medium"
                  >
                    <ClipboardCheck className="w-7 h-7 mx-auto mb-2 text-slate-400" />
                    Tidak ada indikator yang sesuai dengan penyaringan RTM saat ini.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const statusMeta = item.status
                    ? STATUS_META[item.status as Exclude<StatusCapaian, ''>]
                    : null;
                  const { value: pctValue, isManual: isPctManual } =
                    getEffectivePersentaseTargetAkhir(item);
                  const recommended = getRecommendedRtmDecision(item);
                  const pencapaian = item.pencapaianTargetAkhir || '';
                  const keputusan = item.keputusanRtm || '';
                  const isTercapaiAkhir = pencapaian === 'TERCAPAI';
                  const isBelumAkhir = pencapaian === 'BELUM';

                  const cycleSummaryNote = (() => {
                    if (item.status === 'Tidak mencapai target') {
                      return 'Belum memenuhi target siklus/standar';
                    }
                    if (item.status === 'mencapai target terakreditasi') {
                      return item.targetSiklus?.trim()
                        ? 'Target bertahap siklus / minimal terakreditasi tercapai'
                        : 'Mencapai ambang minimal terakreditasi';
                    }
                    if (
                      item.status === 'mencapai target unggul' ||
                      item.status === 'melampaui target unggul'
                    ) {
                      return 'Mencapai / melampaui standar unggul';
                    }
                    return 'Belum dievaluasi di Lembar Kerja';
                  })();

                  const pctBarColor =
                    pctValue >= 100
                      ? 'bg-emerald-600'
                      : pctValue >= 70
                        ? 'bg-blue-600'
                        : pctValue >= 50
                          ? 'bg-amber-500'
                          : 'bg-rose-600';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                      {/* Kode & Unit */}
                      <td className="py-3 px-3 space-y-1">
                        <div className="font-mono font-bold text-slate-900 whitespace-nowrap tabular-nums">
                          {item.code}
                        </div>
                        <div className="text-[11px] font-medium text-slate-600 leading-snug">
                          {config.id === 'LAMDIK_PBA' ? item.groupName : item.groupId}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono tabular-nums">
                          {config.itemCodePrefixLabel} {item.indikatorNo}
                        </div>
                      </td>

                      {/* Indikator, Target Siklus & Target Akhir */}
                      <td className="py-3 px-3 text-slate-800 space-y-1.5">
                        <div className="font-semibold leading-snug">{item.aspek}</div>
                        <div className="text-[11px] text-brand-900">
                          <span className="font-semibold">Target Siklus Ini:</span>{' '}
                          {item.targetSiklus?.trim()
                            ? item.targetSiklus
                            : 'Mengacu langsung Target Akhir (Unggul)'}
                        </div>
                        <div className="text-[11px] text-emerald-800">
                          <span className="font-semibold">Target Akhir (Unggul):</span>{' '}
                          {item.targetUnggul}
                        </div>
                        <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200/80 rounded-lg px-2 py-1 space-y-1">
                          <div>
                            <span className="font-semibold text-slate-700">Realisasi:</span>{' '}
                            {item.realisasi || '-'}
                          </div>
                          {isUploadedEvidenceUrl(item.evidenceLink) && (
                            <a
                              href={item.evidenceLink.trim()}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-700 hover:underline"
                            >
                              <ExternalLink className="w-3 h-3 shrink-0" />
                              <span className="truncate max-w-[200px]">
                                Berkas: {extractEvidenceFileName(item.evidenceLink)}
                              </span>
                            </a>
                          )}
                        </div>
                      </td>

                      {/* Ketercapaian Siklus */}
                      <td className="py-3 px-3 space-y-1.5">
                        {statusMeta ? (
                          <div
                            className={`inline-flex items-start gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-bold border leading-tight ${statusMeta.bgClass} ${statusMeta.textClass} ${statusMeta.borderClass}`}
                          >
                            {item.status === 'Tidak mencapai target' ? (
                              <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            ) : (
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                            )}
                            <span>{statusMeta.shortLabel}</span>
                          </div>
                        ) : (
                          <span className="inline-block px-2 py-1 rounded-lg text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
                            Belum Diisi
                          </span>
                        )}
                        <p className="text-[11px] text-slate-500 leading-snug">
                          {cycleSummaryNote}
                        </p>
                      </td>

                      {/* % Ketercapaian Target Akhir */}
                      <td className="py-3 px-3 space-y-2">
                        <InlinePercentInput
                          effectiveValue={pctValue}
                          isManual={isPctManual}
                          disabled={!isOperatorLpm}
                          ariaLabel={`Persentase ketercapaian target akhir ${item.code}`}
                          onCommit={(nextPct) =>
                            onUpdatePersentaseTargetAkhir(item.id, nextPct)
                          }
                        />
                        <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full transition-all ${pctBarColor}`}
                            style={{ width: `${pctValue}%` }}
                          />
                        </div>
                        <p className="text-[10px] text-slate-500 leading-snug">
                          {isPctManual ? (
                            <>
                              Input manual terhadap <strong>Target Akhir (Unggul)</strong>{' '}
                              (estimasi status: {getDefaultPersentaseTargetAkhir(item.status)}%).
                            </>
                          ) : (
                            <>
                              Estimasi dari status terhadap <strong>Target Akhir (Unggul)</strong>;
                              ubah angka % jika realisasi bertahap (misal 3/5 = 60%).
                            </>
                          )}
                        </p>
                      </td>

                      {/* Keputusan RTM */}
                      <td className="py-3 px-3 space-y-2.5">
                        {/* Step 1: Pencapaian Target Akhir */}
                        <div className="space-y-1">
                          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                            1. Mencapai Target Akhir (Unggul)?
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              disabled={!isOperatorLpm}
                              onClick={() => {
                                const nextKep: Exclude<KeputusanRtm, ''> =
                                  keputusan === 'DITINGKATKAN' ||
                                  (keputusan === '' &&
                                    recommended.keputusan === 'DITINGKATKAN')
                                    ? 'DITINGKATKAN'
                                    : 'DIPERTAHANKAN';
                                onUpdateRtmDecision(item.id, 'TERCAPAI', nextKep);
                              }}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed text-center ${
                                isTercapaiAkhir
                                  ? 'bg-emerald-700 text-white border-emerald-700'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50'
                              }`}
                            >
                              Ya, Tercapai
                            </button>
                            <button
                              type="button"
                              disabled={!isOperatorLpm}
                              onClick={() =>
                                onUpdateRtmDecision(
                                  item.id,
                                  'BELUM',
                                  'TINDAK_LANJUT_PEMENUHAN'
                                )
                              }
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed text-center ${
                                isBelumAkhir
                                  ? 'bg-rose-700 text-white border-rose-700'
                                  : 'bg-white text-slate-700 border-slate-300 hover:bg-rose-50'
                              }`}
                            >
                              Belum Tercapai
                            </button>
                          </div>
                        </div>

                        {/* Step 2: Langkah Selanjutnya */}
                        <div className="space-y-1 pt-1 border-t border-slate-100">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                              2. Langkah Selanjutnya (RTM)
                            </span>
                            {isOperatorLpm && pencapaian !== '' && (
                              <button
                                type="button"
                                onClick={() => onUpdateRtmDecision(item.id, '', '')}
                                className="text-[10px] text-slate-400 hover:text-slate-600 underline cursor-pointer no-print"
                              >
                                Reset
                              </button>
                            )}
                          </div>

                          {isTercapaiAkhir ? (
                            <div className="space-y-1.5">
                              <div className="grid grid-cols-2 gap-1.5">
                                <button
                                  type="button"
                                  disabled={!isOperatorLpm}
                                  onClick={() =>
                                    onUpdateRtmDecision(
                                      item.id,
                                      'TERCAPAI',
                                      'DIPERTAHANKAN'
                                    )
                                  }
                                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1 ${
                                    keputusan === 'DIPERTAHANKAN'
                                      ? 'bg-blue-700 text-white border-blue-700'
                                      : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50'
                                  }`}
                                >
                                  <ShieldCheck className="w-3 h-3 shrink-0" />
                                  Dipertahankan
                                </button>
                                <button
                                  type="button"
                                  disabled={!isOperatorLpm}
                                  onClick={() =>
                                    onUpdateRtmDecision(
                                      item.id,
                                      'TERCAPAI',
                                      'DITINGKATKAN'
                                    )
                                  }
                                  className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center justify-center gap-1 ${
                                    keputusan === 'DITINGKATKAN'
                                      ? 'bg-emerald-700 text-white border-emerald-700'
                                      : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50'
                                  }`}
                                >
                                  <ArrowUpRight className="w-3 h-3 shrink-0" />
                                  Ditingkatkan
                                </button>
                              </div>
                              {keputusan && (
                                <p className="text-[10px] text-slate-600 leading-snug">
                                  {KEPUTUSAN_RTM_META[keputusan].description}
                                </p>
                              )}
                            </div>
                          ) : isBelumAkhir ? (
                            <div className="rounded-lg bg-rose-50 border border-rose-200 px-2.5 py-2 space-y-0.5">
                              <div className="flex items-center gap-1 text-[11px] font-bold text-rose-800">
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                                Temuan — Tindak Lanjut Pemenuhan
                              </div>
                              <p className="text-[10px] text-rose-700 leading-snug">
                                Dilanjutkan sebagai temuan AMI untuk ditindaklanjuti hingga target akhir terpenuhi.
                              </p>
                            </div>
                          ) : (
                            <div className="rounded-lg bg-slate-50 border border-slate-200 px-2.5 py-1.5 text-[10px] text-slate-500 space-y-0.5">
                              <div>Belum ditetapkan di RTM.</div>
                              <div className="text-brand-800 font-medium">
                                Saran sistem:{' '}
                                {recommended.pencapaian === 'TERCAPAI'
                                  ? `Tercapai Target Akhir -> ${KEPUTUSAN_RTM_META[recommended.keputusan].shortLabel}`
                                  : 'Belum Tercapai -> Temuan Tindak Lanjut Pemenuhan'}
                              </div>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* RTL / Strategi */}
                      <td className="py-3 px-3">
                        <InlineRtlArea
                          value={item.catatanRtl}
                          ariaLabel={`Rencana tindak lanjut atau peningkatan ${item.code}`}
                          placeholder={
                            isTercapaiAkhir
                              ? 'Catat langkah mempertahankan mutu atau target peningkatan berikutnya...'
                              : 'Uraikan akar masalah temuan & rencana tindak lanjut pemenuhan...'
                          }
                          onCommit={(val) =>
                            onUpdateRtlField(item.id, 'catatanRtl', val)
                          }
                        />
                      </td>

                      {/* PJ, Target Waktu & Status RTL */}
                      <td className="py-3 px-3 space-y-2">
                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Penanggung Jawab (PJ)
                          </span>
                          <PjSelect
                            disabled={!isOperatorLpm}
                            ariaLabel={`PJ ${item.code}`}
                            value={resolveEffectivePj(item)}
                            onChange={(val) => onUpdateRtlField(item.id, 'pic', val)}
                          />
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Target Waktu
                          </span>
                          <InlineField
                            type="date"
                            ariaLabel={`Target waktu ${item.code}`}
                            value={item.targetWaktu || '2027-02-28'}
                            onCommit={(val) =>
                              onUpdateRtlField(item.id, 'targetWaktu', val)
                            }
                          />
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Status Pelaksanaan
                          </span>
                          <select
                            aria-label={`Status RTL ${item.code}`}
                            value={item.statusRtl}
                            onChange={(e) =>
                              onUpdateRtlField(item.id, 'statusRtl', e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold text-slate-800 focus:border-brand-700 focus:outline-none"
                          >
                            {STATUS_RTL_OPTIONS.map((opt) => (
                              <option key={opt} value={opt}>
                                {opt}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official Lembar Pengesahan STAI Imam Syafi'i Cianjur */}
      <section
        aria-label="Lembar Pengesahan Pimpinan dan LPM"
        className="bg-white rounded-2xl border border-slate-200 p-6 print-break-inside-avoid"
      >
        <div className="border-b border-slate-200 pb-4 mb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-brand-700">
              Lembar Pengesahan Dokumen AMI &amp; RTM · {config.shortLabel}
            </span>
            <h2 className="text-lg font-bold text-slate-900 font-display mt-0.5">
              Sekolah Tinggi Agama Islam (STAI) Imam Syafi&apos;i Cianjur
            </h2>
            <p className="text-xs text-slate-500">
              Jl. Sarongge No. 16, RT 01/RW 04, Desa Ciputri, Kec. Pacet, Kab. Cianjur, Jawa Barat
            </p>
          </div>
          <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2 space-y-0.5">
            <div>
              Tanggal Audit/Pengesahan:{' '}
              <strong className="text-slate-900">{formattedApprovalDate}</strong>
            </div>
            <div>
              Auditee Aktif:{' '}
              <strong className="text-slate-900">{session.kaprodiAuditee}</strong> ·{' '}
              <span className="text-brand-700 font-semibold">{session.statusDokumen}</span>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-center">
          {OFFICIAL_SIGNATORIES.map((sig) => (
            <div
              key={sig.name}
              className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 flex flex-col justify-between min-h-[205px]"
            >
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  {sig.header}
                </p>
                <p className="text-sm font-bold text-slate-900 mt-1">
                  {sig.roleTitle}
                </p>
              </div>
              <div className="my-6 border-b border-dashed border-slate-400 pb-1 text-[11px] text-slate-400">
                {sig.signatureHint}
              </div>
              <div>
                <p className="text-sm font-bold text-slate-900">{sig.name}</p>
                <p className="text-xs text-slate-600 mt-0.5 font-mono tabular-nums">
                  {sig.idLabel}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
