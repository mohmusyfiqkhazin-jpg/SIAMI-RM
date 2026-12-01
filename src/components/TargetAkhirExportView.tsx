import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  Layers,
  Printer,
  TableProperties,
} from 'lucide-react';
import {
  KEPUTUSAN_RTM_META,
  getEffectivePersentaseTargetAkhir,
} from '../data/instruments';
import {
  TargetAkhirDatasetEntry,
  exportAllRiskManagementCsv,
  exportAtlCsv,
  exportPeningkatanMutuCsv,
  exportTargetAkhirCompleteCsv,
  exportTargetAkhirGroupSummaryCsv,
} from '../lib/csvExport';
import { InstrumentConfig } from '../types';

interface TargetAkhirExportViewProps {
  activeConfig: InstrumentConfig;
  activeDataset: TargetAkhirDatasetEntry;
  allInstrumentDatasets: TargetAkhirDatasetEntry[];
  onNotifyExport: (message: string) => void;
}

export const TargetAkhirExportView: React.FC<TargetAkhirExportViewProps> = ({
  activeConfig,
  activeDataset,
  allInstrumentDatasets,
  onNotifyExport,
}) => {
  const [scope, setScope] = useState<'ACTIVE' | 'ALL_INSTRUMENTS'>('ALL_INSTRUMENTS');

  const selectedEntries = useMemo(
    () => (scope === 'ALL_INSTRUMENTS' ? allInstrumentDatasets : [activeDataset]),
    [scope, allInstrumentDatasets, activeDataset]
  );

  const flatRows = useMemo(() => {
    return selectedEntries.flatMap((entry) =>
      entry.items.map((item) => ({
        config: entry.config,
        session: entry.session,
        item,
      }))
    );
  }, [selectedEntries]);

  const metrics = useMemo(() => {
    let pctSum = 0;
    let full100Count = 0;
    let dipertahankan = 0;
    let ditingkatkan = 0;
    let pemenuhan = 0;
    let undecided = 0;

    for (const row of flatRows) {
      const { value: pct } = getEffectivePersentaseTargetAkhir(row.item);
      pctSum += pct;
      if (pct >= 100) full100Count += 1;

      if (row.item.pencapaianTargetAkhir === 'TERCAPAI') {
        if (row.item.keputusanRtm === 'DITINGKATKAN') ditingkatkan += 1;
        else dipertahankan += 1;
      } else if (row.item.pencapaianTargetAkhir === 'BELUM') {
        pemenuhan += 1;
      } else {
        undecided += 1;
      }
    }

    const total = flatRows.length;
    const avgPct = total > 0 ? Math.round(pctSum / total) : 0;

    return {
      total,
      avgPct,
      full100Count,
      dipertahankan,
      ditingkatkan,
      pemenuhan,
      undecided,
    };
  }, [flatRows]);

  const scopeSlug =
    scope === 'ALL_INSTRUMENTS'
      ? 'SEMUA_3_INSTRUMEN'
      : `${activeConfig.id}_${activeDataset.session.cycleId || 'default'}`;

  const handleDownloadAllTargetAkhir = () => {
    exportTargetAkhirCompleteCsv(selectedEntries, scopeSlug);
    onNotifyExport(
      `Ekspor lengkap sesuai Target Akhir (${metrics.total} butir) berhasil diunduh.`
    );
  };

  const handleDownloadGroupSummary = () => {
    exportTargetAkhirGroupSummaryCsv(selectedEntries, scopeSlug);
    onNotifyExport('Rekapitulasi Target Akhir per Klaster/Kriteria berhasil diunduh.');
  };

  const handleDownloadAtlOnly = () => {
    const atlSubset = activeDataset.items.filter((item) => {
      if (item.pencapaianTargetAkhir === 'BELUM') return true;
      if (item.keputusanRtm === 'TINDAK_LANJUT_PEMENUHAN') return true;
      if (item.pencapaianTargetAkhir === 'TERCAPAI') return false;
      return item.status === 'Tidak mencapai target';
    });
    exportAtlCsv(
      activeConfig,
      activeDataset.session,
      atlSubset,
      activeDataset.session.cycleId || 'default'
    );
    onNotifyExport(
      `Data Pengendalian RTL / ATL ${activeConfig.codeLabel} (${atlSubset.length} butir) berhasil diunduh.`
    );
  };

  const handleDownloadImprovementOnly = () => {
    const impSubset = activeDataset.items.filter((item) => {
      if (item.pencapaianTargetAkhir === 'BELUM') return false;
      if (item.pencapaianTargetAkhir === 'TERCAPAI') return true;
      return (
        item.status === 'mencapai target unggul' ||
        item.status === 'melampaui target unggul'
      );
    });
    exportPeningkatanMutuCsv(
      activeConfig,
      activeDataset.session,
      impSubset,
      activeDataset.session.cycleId || 'default'
    );
    onNotifyExport(
      `Data Peningkatan Mutu ${activeConfig.codeLabel} (${impSubset.length} butir) berhasil diunduh.`
    );
  };

  const handleDownloadRiskRegister = () => {
    const totalRisks = selectedEntries.reduce(
      (acc, entry) => acc + (entry.riskItems?.length || 0),
      0
    );
    exportAllRiskManagementCsv(selectedEntries, scopeSlug);
    onNotifyExport(
      `Register Risiko Terpadu (${totalRisks} item risiko) berhasil diunduh.`
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Scope Selector */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div className="space-y-1">
            <div className="text-xs font-bold uppercase tracking-wider text-brand-700">
              Pusat Ekspor Data Terpadu · Target Akhir (Unggul)
            </div>
            <h2 className="text-xl font-extrabold text-slate-900 font-display">
              Ekspor Data Lengkap Sesuai Target Akhir (Unggul)
            </h2>
            <p className="text-xs text-slate-600 max-w-3xl">
              Unduh seluruh data capaian, persentase ketercapaian terhadap Target Akhir (Unggul), keputusan RTM (Dipertahankan / Ditingkatkan / Temuan Pemenuhan), serta pengendalian RTL/ATL untuk satu instrumen maupun gabungan ketiga instrumen (IAPT, IA ASH, dan IA PBA).
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 shrink-0 no-print">
            <button
              type="button"
              onClick={() => setScope('ALL_INSTRUMENTS')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                scope === 'ALL_INSTRUMENTS'
                  ? 'bg-brand-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Semua Instrumen (IAPT + IA ASH + IA PBA)
            </button>
            <button
              type="button"
              onClick={() => setScope('ACTIVE')}
              className={`px-3 py-2 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                scope === 'ACTIVE'
                  ? 'bg-brand-900 text-white'
                  : 'text-slate-700 hover:text-slate-900'
              }`}
            >
              Hanya {activeConfig.codeLabel}
            </button>
          </div>
        </div>

        {/* Summary KPI Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Total Baris Ekspor
            </div>
            <div className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums mt-1">
              {metrics.total}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">
              {selectedEntries.length} instrumen aktif
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Rata-rata Target Akhir
            </div>
            <div className="text-2xl font-extrabold font-mono text-brand-900 tabular-nums mt-1">
              {metrics.avgPct}%
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
              {metrics.full100Count} butir mencapai 100%
            </div>
          </div>

          <div className="rounded-xl border border-blue-200 bg-blue-50/60 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-blue-800">
              Dipertahankan
            </div>
            <div className="text-2xl font-extrabold font-mono text-blue-800 tabular-nums mt-1">
              {metrics.dipertahankan}
            </div>
            <div className="text-[11px] text-blue-700 mt-0.5">
              Target akhir tercapai
            </div>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
              Ditingkatkan
            </div>
            <div className="text-2xl font-extrabold font-mono text-emerald-800 tabular-nums mt-1">
              {metrics.ditingkatkan}
            </div>
            <div className="text-[11px] text-emerald-700 mt-0.5">
              Standar dinaikkan
            </div>
          </div>

          <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-3.5">
            <div className="text-[11px] font-bold uppercase tracking-wider text-rose-800">
              Temuan Pemenuhan
            </div>
            <div className="text-2xl font-extrabold font-mono text-rose-800 tabular-nums mt-1">
              {metrics.pemenuhan}
            </div>
            <div className="text-[11px] text-rose-700 mt-0.5 tabular-nums">
              {metrics.undecided} belum diputuskan
            </div>
          </div>
        </div>

        {/* Export Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 no-print">
          <button
            type="button"
            onClick={handleDownloadAllTargetAkhir}
            className="text-left p-4 rounded-xl bg-brand-900 hover:bg-brand-800 text-white transition cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gold-400">
                Ekspor Utama (CSV)
              </span>
              <FileSpreadsheet className="w-4 h-4 text-gold-400 shrink-0" />
            </div>
            <div>
              <div className="text-sm font-bold leading-snug">
                Semua Data Sesuai Target Akhir
              </div>
              <p className="text-[11px] text-emerald-100/90 mt-1">
                24 kolom lengkap: target akhir unggul, target siklus, % capaian, keputusan RTM, dan ATL ({metrics.total} butir).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleDownloadGroupSummary}
            className="text-left p-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 transition cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-brand-700">
                Rekapitulasi (CSV)
              </span>
              <TableProperties className="w-4 h-4 text-brand-700 shrink-0" />
            </div>
            <div>
              <div className="text-sm font-bold leading-snug">
                Rekap per Klaster / Kriteria
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Rata-rata % Target Akhir dan distribusi Dipertahankan, Ditingkatkan, serta Pemenuhan.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={handleDownloadAtlOnly}
            className="text-left p-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 transition cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-rose-700">
                Khusus ATL ({activeConfig.codeLabel})
              </span>
              <FileSpreadsheet className="w-4 h-4 text-rose-700 shrink-0" />
            </div>
            <div>
              <div className="text-sm font-bold leading-snug">
                Daftar Temuan &amp; Pengendalian RTL
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Fokus indikator yang dilanjutkan untuk pemenuhan Target Akhir.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="text-left p-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-300 text-slate-900 transition cursor-pointer flex flex-col justify-between gap-2"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-600">
                Dokumen Cetak / PDF
              </span>
              <Printer className="w-4 h-4 text-slate-700 shrink-0" />
            </div>
            <div>
              <div className="text-sm font-bold leading-snug">
                Cetak Matriks Target Akhir
              </div>
              <p className="text-[11px] text-slate-500 mt-1">
                Cetak langsung pratinjau tabel Target Akhir ke format PDF resmi.
              </p>
            </div>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-5 no-print">
          <button
            type="button"
            onClick={handleDownloadRiskRegister}
            className="text-xs font-semibold text-brand-800 hover:text-brand-950 underline cursor-pointer"
          >
            Unduh Register Risiko ({scope === 'ALL_INSTRUMENTS' ? 'Semua 3 Instrumen' : activeConfig.codeLabel}) (.csv)
          </button>
          <button
            type="button"
            onClick={handleDownloadImprovementOnly}
            className="text-xs font-semibold text-emerald-800 hover:text-emerald-950 underline cursor-pointer"
          >
            Unduh khusus data Peningkatan Mutu ({activeConfig.codeLabel}) (.csv)
          </button>
        </div>
      </section>

      {/* Live Preview Table Aligned to Target Akhir */}
      <section className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-slate-50/70">
          <div>
            <h3 className="text-sm font-bold text-slate-900">
              Pratinjau Data Ketercapaian Target Akhir (Unggul)
            </h3>
            <p className="text-xs text-slate-500">
              Menampilkan {flatRows.length} indikator yang akan disertakan dalam file ekspor CSV.
            </p>
          </div>
          <span className="text-xs font-mono font-semibold text-brand-800 tabular-nums">
            Rata-rata Capaian: {metrics.avgPct}%
          </span>
        </div>

        <div className="overflow-x-auto table-container max-h-[540px]">
          <table className="w-full text-left border-collapse text-xs">
            <thead className="sticky top-0 z-10 bg-slate-900 text-white uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-3 font-bold w-24">Instrumen</th>
                <th className="py-3 px-3 font-bold w-24">Kode</th>
                <th className="py-3 px-3 font-bold min-w-[230px]">
                  Aspek &amp; Target Akhir (Unggul)
                </th>
                <th className="py-3 px-3 font-bold min-w-[170px]">
                  Target Siklus &amp; Realisasi
                </th>
                <th className="py-3 px-3 font-bold w-28 text-right">% Target Akhir</th>
                <th className="py-3 px-3 font-bold w-48">Keputusan RTM</th>
                <th className="py-3 px-3 font-bold w-40">PIC &amp; Status RTL</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {flatRows.map(({ config, item }) => {
                const { value: pct } = getEffectivePersentaseTargetAkhir(item);
                const keputusanLabel = item.keputusanRtm
                  ? KEPUTUSAN_RTM_META[item.keputusanRtm].shortLabel
                  : 'Belum Diputuskan';
                const pencapaianText =
                  item.pencapaianTargetAkhir === 'TERCAPAI'
                    ? 'Tercapai Target Akhir'
                    : item.pencapaianTargetAkhir === 'BELUM'
                      ? 'Belum Mencapai'
                      : 'Belum Ditentukan';

                return (
                  <tr key={`${config.id}-${item.id}`} className="hover:bg-slate-50/70 align-top">
                    <td className="py-2.5 px-3 font-mono font-bold text-brand-900 whitespace-nowrap">
                      {config.codeLabel}
                    </td>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {item.code}
                    </td>
                    <td className="py-2.5 px-3 space-y-1">
                      <div className="font-semibold text-slate-900 leading-snug">
                        {item.aspek}
                      </div>
                      <div className="text-[11px] text-emerald-800">
                        <strong>Target Akhir:</strong> {item.targetUnggul}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 space-y-1 text-[11px]">
                      {item.targetSiklus?.trim() && (
                        <div className="text-brand-900">
                          <strong>Siklus:</strong> {item.targetSiklus}
                        </div>
                      )}
                      <div className="text-slate-600">
                        <strong>Realisasi:</strong> {item.realisasi || '-'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {pct}%
                    </td>
                    <td className="py-2.5 px-3 space-y-0.5">
                      <div className="font-semibold text-slate-900">{keputusanLabel}</div>
                      <div className="text-[11px] text-slate-500">{pencapaianText}</div>
                    </td>
                    <td className="py-2.5 px-3 space-y-0.5 text-[11px]">
                      <div className="font-medium text-slate-800">
                        {item.pic || config.defaultPic}
                      </div>
                      <div className="text-slate-500">{item.statusRtl}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
