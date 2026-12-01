import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Award,
  ExternalLink,
  Search,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import {
  PJ_OPTIONS,
  STATUS_META,
  STATUS_RTL_OPTIONS,
  getEffectivePersentaseTargetAkhir,
  resolveEffectivePj,
} from '../data/instruments';
import {
  extractEvidenceFileName,
  isUploadedEvidenceUrl,
} from '../lib/evidenceUpload';
import { PjSelect } from './PjSelect';
import {
  AuditItem,
  InstrumentConfig,
  KeputusanRtm,
  PencapaianTargetAkhir,
  StatusCapaian,
} from '../types';

const InlineInput: React.FC<{
  value: string;
  placeholder?: string;
  type?: 'text' | 'date';
  ariaLabel: string;
  onCommit: (val: string) => void;
}> = ({ value, placeholder, type = 'text', ariaLabel, onCommit }) => {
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
        if (type === 'date') onCommit(e.target.value);
      }}
      onBlur={() => {
        if (draft !== value) onCommit(draft);
      }}
      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-700 focus:outline-none"
    />
  );
};

const InlineTextarea: React.FC<{
  value: string;
  placeholder: string;
  disabled?: boolean;
  ariaLabel: string;
  onCommit: (val: string) => void;
}> = ({ value, placeholder, disabled = false, ariaLabel, onCommit }) => {
  const [draft, setDraft] = useState(value);
  useEffect(() => {
    setDraft(value);
  }, [value]);

  return (
    <textarea
      rows={3}
      maxLength={4000}
      disabled={disabled}
      aria-label={ariaLabel}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (!disabled && draft !== value) onCommit(draft);
      }}
      placeholder={placeholder}
      className="w-full rounded-lg border border-slate-300 bg-white p-2 text-xs text-slate-800 leading-relaxed focus:border-brand-700 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
    />
  );
};

interface QualityImprovementViewProps {
  config: InstrumentConfig;
  items: AuditItem[];
  isOperatorLpm?: boolean;
  lockedDivision?: string | null;
  onUpdateField: (
    itemId: string,
    field: 'targetSiklus' | 'catatanRtl' | 'pic' | 'targetWaktu' | 'statusRtl',
    value: string
  ) => void;
  onUpdateRtmDecision: (
    itemId: string,
    pencapaianTargetAkhir: PencapaianTargetAkhir,
    keputusanRtm: KeputusanRtm
  ) => void;
}

export const QualityImprovementView: React.FC<QualityImprovementViewProps> = ({
  config,
  items,
  isOperatorLpm = true,
  lockedDivision = null,
  onUpdateField,
  onUpdateRtmDecision,
}) => {
  const [modeFilter, setModeFilter] = useState<'ALL' | 'DIPERTAHANKAN' | 'DITINGKATKAN'>('ALL');
  const [pjFilter, setPjFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  // Indicators in Peningkatan Mutu (P stage of PPEPP):
  // Items established as TERCAPAI at RTM (Dipertahankan / Ditingkatkan),
  // OR items already at Unggul / Melampaui Unggul unless explicitly moved to BELUM.
  const improvementItems = useMemo(() => {
    return items.filter((item) => {
      if (item.pencapaianTargetAkhir === 'BELUM') return false;
      if (item.pencapaianTargetAkhir === 'TERCAPAI') return true;
      return (
        item.status === 'mencapai target unggul' ||
        item.status === 'melampaui target unggul'
      );
    });
  }, [items]);

  const counts = useMemo(() => {
    let dipertahankan = 0;
    let ditingkatkan = 0;
    let avgPctSum = 0;

    for (const it of improvementItems) {
      const effectiveKep: KeputusanRtm =
        it.keputusanRtm ||
        (it.status === 'melampaui target unggul' ? 'DITINGKATKAN' : 'DIPERTAHANKAN');
      if (effectiveKep === 'DITINGKATKAN') ditingkatkan += 1;
      else dipertahankan += 1;
      avgPctSum += getEffectivePersentaseTargetAkhir(it).value;
    }

    const total = improvementItems.length;
    const avgPct = total > 0 ? Math.round(avgPctSum / total) : 0;
    return { total, dipertahankan, ditingkatkan, avgPct };
  }, [improvementItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return improvementItems.filter((item) => {
      const effectivePj = resolveEffectivePj(item);
      const effectiveKep: KeputusanRtm =
        item.keputusanRtm === 'DITINGKATKAN' ||
        item.keputusanRtm === 'DIPERTAHANKAN'
          ? item.keputusanRtm
          : item.status === 'melampaui target unggul'
            ? 'DITINGKATKAN'
            : 'DIPERTAHANKAN';
      if (modeFilter !== 'ALL' && effectiveKep !== modeFilter) return false;
      if (pjFilter !== 'ALL' && effectivePj !== pjFilter) return false;
      if (q) {
        const hay = [
          item.code,
          item.groupName,
          item.aspek,
          item.targetUnggul,
          item.targetSiklus || '',
          item.catatanRtl,
          effectivePj,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [improvementItems, modeFilter, pjFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Indikator Peningkatan Mutu
          </div>
          <div className="text-2xl font-extrabold font-display text-slate-900 tabular-nums">
            {counts.total}
          </div>
          <p className="text-xs text-slate-600">
            Memenuhi Target Akhir (Unggul) · {config.codeLabel}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
            Dipertahankan (Pengendalian)
          </div>
          <div className="text-2xl font-extrabold font-display text-blue-700 tabular-nums">
            {counts.dipertahankan}
          </div>
          <p className="text-xs text-slate-500">
            Menjaga konsistensi standar unggul saat ini
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
            Ditingkatkan (Standar Baru)
          </div>
          <div className="text-2xl font-extrabold font-display text-emerald-700 tabular-nums">
            {counts.ditingkatkan}
          </div>
          <p className="text-xs text-slate-500">
            Menaikkan standar melampaui target unggul
          </p>
        </div>

        <div className="bg-brand-900 text-white rounded-2xl border border-brand-800 p-4 space-y-1">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-gold-400">
              Rata-rata Capaian
            </span>
            <Award className="w-4 h-4 text-gold-400" />
          </div>
          <div className="text-2xl font-extrabold font-mono text-white tabular-nums">
            {counts.avgPct}%
          </div>
          <p className="text-xs text-emerald-100">
            Terhadap Target Akhir (Unggul)
          </p>
        </div>
      </section>

      {/* Main Improvement Table */}
      <section className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
        <div className="border-b border-slate-200 pb-4">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-700">
            Tahap Peningkatan (PPEPP) · {config.shortLabel}
          </div>
          <h2 className="text-lg font-bold text-slate-900 font-display mt-0.5">
            Peningkatan Mutu &amp; Penetapan Standar Baru (Dipertahankan / Ditingkatkan)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Kelola indikator yang telah mencapai Target Akhir (Unggul), tentukan apakah standar dipertahankan atau ditingkatkan melampaui capaian saat ini, serta tetapkan target baru untuk siklus berikutnya.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setModeFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                modeFilter === 'ALL'
                  ? 'bg-brand-900 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>Semua Peningkatan Mutu</span>
              <span className="font-mono text-[11px] tabular-nums opacity-80">
                {counts.total}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setModeFilter('DIPERTAHANKAN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                modeFilter === 'DIPERTAHANKAN'
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>Dipertahankan</span>
              <span className="font-mono text-[11px] tabular-nums opacity-80">
                {counts.dipertahankan}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setModeFilter('DITINGKATKAN')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                modeFilter === 'DITINGKATKAN'
                  ? 'bg-emerald-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              <span>Ditingkatkan</span>
              <span className="font-mono text-[11px] tabular-nums opacity-80">
                {counts.ditingkatkan}
              </span>
            </button>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
            <select
              aria-label="Filter Penanggung Jawab (PJ) Peningkatan Mutu"
              disabled={Boolean(lockedDivision)}
              value={lockedDivision || pjFilter}
              onChange={(e) => setPjFilter(e.target.value)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:border-brand-700 disabled:bg-slate-100 disabled:text-slate-600"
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

            <div className="relative w-full md:w-72">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari kode, indikator, PJ, atau strategi..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto table-container">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-brand-950 text-white uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3 font-bold w-24">Kode</th>
                <th className="py-3 px-3 font-bold min-w-[230px]">
                  Indikator &amp; Capaian Target Akhir
                </th>
                <th className="py-3 px-3 font-bold w-48">
                  Keputusan Mutu (PPEPP)
                </th>
                <th className="py-3 px-3 font-bold min-w-[210px]">
                  Target Baru / Peningkatan Siklus Berikutnya
                </th>
                <th className="py-3 px-3 font-bold min-w-[220px]">
                  Strategi Pemeliharaan / Peningkatan Standar
                </th>
                <th className="py-3 px-3 font-bold w-56">
                  PJ, Jadwal &amp; Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-slate-500 bg-slate-50/50 font-medium"
                  >
                    <TrendingUp className="w-7 h-7 mx-auto mb-2 text-slate-400" />
                    Belum ada indikator berstatus Mencapai Target Akhir untuk peningkatan mutu.
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const statusMeta = item.status
                    ? STATUS_META[item.status as Exclude<StatusCapaian, ''>]
                    : null;
                  const { value: pct } = getEffectivePersentaseTargetAkhir(item);
                  const effectiveKep: Exclude<KeputusanRtm, ''> =
                    item.keputusanRtm === 'DITINGKATKAN' ||
                    item.keputusanRtm === 'DIPERTAHANKAN'
                      ? item.keputusanRtm
                      : item.status === 'melampaui target unggul'
                        ? 'DITINGKATKAN'
                        : 'DIPERTAHANKAN';

                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70 align-top">
                      <td className="py-3 px-3 space-y-1">
                        <div className="font-mono font-bold text-slate-900 tabular-nums">
                          {item.code}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {config.id === 'LAMDIK_PBA' ? item.groupName : item.groupId}
                        </div>
                      </td>

                      <td className="py-3 px-3 space-y-1.5">
                        <div className="font-semibold text-slate-900 leading-snug">
                          {item.aspek}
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
                        <div className="flex items-center gap-2 text-[11px] font-mono tabular-nums text-emerald-700 font-bold">
                          <span>Capaian Target Akhir: {pct}%</span>
                          {statusMeta && (
                            <span className="font-sans font-medium text-slate-500">
                              · {statusMeta.shortLabel}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3 px-3 space-y-2">
                        <div className="grid grid-cols-1 gap-1.5">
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
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-1.5 ${
                              effectiveKep === 'DIPERTAHANKAN'
                                ? 'bg-blue-700 text-white border-blue-700'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-blue-50'
                            }`}
                          >
                            <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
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
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed inline-flex items-center gap-1.5 ${
                              effectiveKep === 'DITINGKATKAN'
                                ? 'bg-emerald-700 text-white border-emerald-700'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-emerald-50'
                            }`}
                          >
                            <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                            Ditingkatkan
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-3 space-y-1">
                        <InlineTextarea
                          disabled={!isOperatorLpm}
                          value={item.targetSiklus || ''}
                          ariaLabel={`Target peningkatan siklus berikutnya ${item.code}`}
                          placeholder="Tetapkan target standar baru / bertahap siklus selanjutnya..."
                          onCommit={(val) =>
                            onUpdateField(item.id, 'targetSiklus', val.trim())
                          }
                        />
                      </td>

                      <td className="py-3 px-3">
                        <InlineTextarea
                          value={item.catatanRtl}
                          ariaLabel={`Strategi peningkatan mutu ${item.code}`}
                          placeholder="Uraikan program pemeliharaan mutu atau inovasi peningkatan..."
                          onCommit={(val) =>
                            onUpdateField(item.id, 'catatanRtl', val)
                          }
                        />
                      </td>

                      <td className="py-3 px-3 space-y-2">
                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Penanggung Jawab (PJ)
                          </span>
                          <PjSelect
                            disabled={!isOperatorLpm}
                            ariaLabel={`PJ peningkatan ${item.code}`}
                            value={resolveEffectivePj(item)}
                            onChange={(val) => onUpdateField(item.id, 'pic', val)}
                          />
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Target Waktu
                          </span>
                          <InlineInput
                            type="date"
                            ariaLabel={`Target waktu peningkatan ${item.code}`}
                            value={item.targetWaktu || '2027-02-28'}
                            onCommit={(val) =>
                              onUpdateField(item.id, 'targetWaktu', val)
                            }
                          />
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Status
                          </span>
                          <select
                            aria-label={`Status peningkatan ${item.code}`}
                            value={item.statusRtl}
                            onChange={(e) =>
                              onUpdateField(item.id, 'statusRtl', e.target.value)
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
    </div>
  );
};
