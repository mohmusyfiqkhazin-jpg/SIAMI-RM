import React from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  ListChecks,
  Star,
} from 'lucide-react';
import { STATUS_META } from '../data/instruments';
import { InstrumentConfig, InstrumentStats, StatusCapaian } from '../types';
import { AuditCharts } from './AuditCharts';

interface ExecutiveSummaryProps {
  config: InstrumentConfig;
  stats: InstrumentStats;
  totalCycleItemsCount?: number;
  onSelectGroupAndOpenWorksheet: (groupId: string) => void;
  onSelectStatusAndOpenWorksheet: (status: StatusCapaian | 'ALL') => void;
  onOpenAllWorksheet: () => void;
  onOpenCycleSettings?: () => void;
}

export const ExecutiveSummary: React.FC<ExecutiveSummaryProps> = ({
  config,
  stats,
  totalCycleItemsCount,
  onSelectGroupAndOpenWorksheet,
  onSelectStatusAndOpenWorksheet,
  onOpenAllWorksheet,
  onOpenCycleSettings,
}) => {
  const pct = (count: number) =>
    stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;

  const isPartialScope =
    typeof totalCycleItemsCount === 'number' && totalCycleItemsCount > stats.total;

  return (
    <div className="space-y-6">
      {/* KPI Bento Grid */}
      <section aria-label="Ringkasan KPI Capaian Audit">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <h2 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Ringkasan Capaian Real-Time{' '}
            <span className="font-normal text-slate-400 normal-case">
              · Klik kartu status untuk memfilter lembar kerja
            </span>
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 font-mono tabular-nums">
            <span>
              Terisi {stats.filled}/{stats.total} ({stats.filledPct}%)
            </span>
            {typeof totalCycleItemsCount === 'number' && (
              <>
                <span className="text-slate-300">·</span>
                <span className={isPartialScope ? 'text-brand-800 font-semibold' : ''}>
                  Lingkup Siklus: {stats.total}/{totalCycleItemsCount} butir
                </span>
              </>
            )}
            {onOpenCycleSettings && (
              <button
                type="button"
                onClick={onOpenCycleSettings}
                className="font-sans text-[11px] font-semibold text-brand-700 hover:text-brand-900 underline cursor-pointer no-print"
              >
                Atur Indikator
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
          {/* Total Aspek / Elemen */}
          <button
            type="button"
            onClick={() => onSelectStatusAndOpenWorksheet('ALL')}
            className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-brand-600 transition cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Total Butir / Aspek
              </span>
              <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-700 flex items-center justify-center shrink-0">
                <ListChecks className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <div className="text-3xl font-extrabold text-slate-900 font-mono tabular-nums">
                {stats.total}
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {stats.filledPct}% telah berstatus ({stats.filled} terisi)
              </p>
            </div>
          </button>

          {/* Melampaui Target Unggul */}
          <button
            type="button"
            onClick={() => onSelectStatusAndOpenWorksheet('melampaui target unggul')}
            className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-emerald-500 transition cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                Melampaui Unggul
              </span>
              <span className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Star className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-emerald-700 font-mono tabular-nums">
                  {stats.counts['melampaui target unggul']}
                </span>
                <span className="text-xs font-semibold text-emerald-700/80 font-mono tabular-nums">
                  {pct(stats.counts['melampaui target unggul'])}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {STATUS_META['melampaui target unggul'].description}
              </p>
            </div>
          </button>

          {/* Mencapai Target Unggul */}
          <button
            type="button"
            onClick={() => onSelectStatusAndOpenWorksheet('mencapai target unggul')}
            className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-blue-500 transition cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                Mencapai Unggul
              </span>
              <span className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-blue-700 font-mono tabular-nums">
                  {stats.counts['mencapai target unggul']}
                </span>
                <span className="text-xs font-semibold text-blue-700/80 font-mono tabular-nums">
                  {pct(stats.counts['mencapai target unggul'])}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {STATUS_META['mencapai target unggul'].description}
              </p>
            </div>
          </button>

          {/* Mencapai Target Terakreditasi */}
          <button
            type="button"
            onClick={() => onSelectStatusAndOpenWorksheet('mencapai target terakreditasi')}
            className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-amber-500 transition cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                Terakreditasi (Min)
              </span>
              <span className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Check className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-amber-700 font-mono tabular-nums">
                  {stats.counts['mencapai target terakreditasi']}
                </span>
                <span className="text-xs font-semibold text-amber-700/80 font-mono tabular-nums">
                  {pct(stats.counts['mencapai target terakreditasi'])}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {STATUS_META['mencapai target terakreditasi'].description}
              </p>
            </div>
          </button>

          {/* Tidak Mencapai Target */}
          <button
            type="button"
            onClick={() => onSelectStatusAndOpenWorksheet('Tidak mencapai target')}
            className="text-left bg-white rounded-2xl p-4 border border-slate-200 hover:border-rose-500 transition cursor-pointer flex flex-col justify-between"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
                Tidak Mencapai
              </span>
              <span className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              <div className="flex items-baseline gap-2">
                <span className="text-3xl font-extrabold text-rose-700 font-mono tabular-nums">
                  {stats.counts['Tidak mencapai target']}
                </span>
                <span className="text-xs font-semibold text-rose-700/80 font-mono tabular-nums">
                  {pct(stats.counts['Tidak mencapai target'])}%
                </span>
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                {STATUS_META['Tidak mencapai target'].description}
              </p>
            </div>
          </button>

          {/* Proyeksi Capaian / Indeks */}
          <div className="bg-brand-900 text-white rounded-2xl p-4 border border-brand-800 flex flex-col justify-between">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-gold-400">
                {config.hasLamdikScoreProjection ? 'Proyeksi LAMDIK' : 'Kepatuhan Mutu'}
              </span>
              <span className="w-8 h-8 rounded-lg bg-white/10 text-gold-400 flex items-center justify-center shrink-0">
                <Award className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-3">
              {config.hasLamdikScoreProjection ? (
                <>
                  <div className="text-lg font-extrabold tracking-tight text-white font-display">
                    {stats.lamdikPredikat}
                  </div>
                  <p className="text-xs text-emerald-100 mt-1 font-mono tabular-nums">
                    Indeks: <strong className="text-gold-400">{stats.lamdikScore.toFixed(2)}</strong> / 4.00
                  </p>
                </>
              ) : (
                <>
                  <div className="text-3xl font-extrabold tracking-tight text-white font-mono tabular-nums">
                    {stats.compliancePct}%
                  </div>
                  <p className="text-[11px] text-emerald-100 mt-1">
                    {stats.compliantCount} dari {stats.total} aspek minimal terakreditasi
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Charts */}
      <AuditCharts config={config} stats={stats} />

      {/* Matriks Rekapitulasi per Klaster / Kriteria */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden print-break-inside-avoid">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">
              Matriks Rekapitulasi per {config.groupLabelSingular}
            </h2>
            <p className="text-xs text-slate-500">
              Klik pada baris {config.groupLabelSingular.toLowerCase()} untuk langsung membuka lembar kerja pemeriksaan
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenAllWorksheet}
            className="text-xs font-semibold text-brand-700 hover:text-brand-900 inline-flex items-center gap-1.5 self-start sm:self-auto cursor-pointer no-print"
          >
            Buka Semua Lembar Kerja <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="overflow-x-auto table-container">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-100/90 text-slate-700 border-b border-slate-200 text-[11px] uppercase tracking-wider">
                <th className="py-3 px-4 font-bold w-12">No</th>
                <th className="py-3 px-4 font-bold">{config.groupLabelSingular}</th>
                <th className="py-3 px-3 text-center font-bold">Jumlah</th>
                <th className="py-3 px-3 text-center font-bold text-rose-700">
                  Tidak Mencapai
                </th>
                <th className="py-3 px-3 text-center font-bold text-amber-700">
                  Terakreditasi
                </th>
                <th className="py-3 px-3 text-center font-bold text-blue-700">
                  Unggul
                </th>
                <th className="py-3 px-3 text-center font-bold text-emerald-700">
                  Melampaui
                </th>
                <th className="py-3 px-4 font-bold w-44">Tingkat Ketercapaian</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {stats.byGroup.map((row) => (
                <tr
                  key={row.groupId}
                  onClick={() => onSelectGroupAndOpenWorksheet(row.groupId)}
                  className="hover:bg-brand-50/70 cursor-pointer transition"
                >
                  <td className="py-3 px-4 text-slate-500 font-mono tabular-nums">
                    {row.no}
                  </td>
                  <td className="py-3 px-4 font-semibold text-slate-900">
                    {config.id === 'LAMDIK_PBA'
                      ? `${row.groupCode}: ${row.groupName}`
                      : row.groupName}
                  </td>
                  <td className="py-3 px-3 text-center font-bold text-slate-800 font-mono tabular-nums">
                    {row.total}
                  </td>
                  <td
                    className={`py-3 px-3 text-center font-mono tabular-nums ${
                      row['Tidak mencapai target'] > 0
                        ? 'font-bold text-rose-700 bg-rose-50/60'
                        : 'text-slate-400'
                    }`}
                  >
                    {row['Tidak mencapai target']}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-amber-700 font-mono tabular-nums">
                    {row['mencapai target terakreditasi']}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-blue-700 font-mono tabular-nums">
                    {row['mencapai target unggul']}
                  </td>
                  <td className="py-3 px-3 text-center font-semibold text-emerald-700 font-mono tabular-nums">
                    {row['melampaui target unggul']}
                  </td>
                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                        <div
                          className="bg-brand-700 h-2 rounded-full transition-all"
                          style={{ width: `${row.compliantPct}%` }}
                        />
                      </div>
                      <span className="text-xs font-bold font-mono text-slate-700 w-10 text-right tabular-nums">
                        {row.compliantPct}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold text-slate-900 border-t-2 border-slate-300">
                <td className="py-3 px-4" colSpan={2}>
                  Total Keseluruhan ({config.shortLabel})
                </td>
                <td className="py-3 px-3 text-center font-mono tabular-nums">
                  {stats.total}
                </td>
                <td className="py-3 px-3 text-center text-rose-700 font-mono tabular-nums">
                  {stats.counts['Tidak mencapai target']}
                </td>
                <td className="py-3 px-3 text-center text-amber-700 font-mono tabular-nums">
                  {stats.counts['mencapai target terakreditasi']}
                </td>
                <td className="py-3 px-3 text-center text-blue-700 font-mono tabular-nums">
                  {stats.counts['mencapai target unggul']}
                </td>
                <td className="py-3 px-3 text-center text-emerald-700 font-mono tabular-nums">
                  {stats.counts['melampaui target unggul']}
                </td>
                <td className="py-3 px-4 font-mono tabular-nums text-xs">
                  {stats.compliantCount}/{stats.total} ({stats.compliancePct}%)
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>
    </div>
  );
};
