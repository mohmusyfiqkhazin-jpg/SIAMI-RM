import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ClipboardList,
  Search,
} from 'lucide-react';
import {
  PJ_OPTIONS,
  STATUS_META,
  STATUS_RTL_OPTIONS,
  getEffectivePersentaseTargetAkhir,
  resolveEffectivePj,
} from '../data/instruments';
import { EvidenceFileUploader } from './EvidenceFileUploader';
import { PjSelect } from './PjSelect';
import {
  AuditItem,
  InstrumentConfig,
  KeputusanRtm,
  PencapaianTargetAkhir,
  StatusCapaian,
  StatusRtl,
} from '../types';

interface InlineFieldProps {
  value: string;
  placeholder?: string;
  type?: 'text' | 'date';
  ariaLabel: string;
  onCommit: (nextVal: string) => void;
}

const InlineField: React.FC<InlineFieldProps> = ({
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
      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-800 focus:border-brand-700 focus:outline-none"
    />
  );
};

const InlineTextarea: React.FC<{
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

const InlinePercentField: React.FC<{
  value: number;
  disabled?: boolean;
  ariaLabel: string;
  onCommit: (nextVal: number) => void;
}> = ({ value, disabled = false, ariaLabel, onCommit }) => {
  const [draft, setDraft] = useState(String(value));

  useEffect(() => {
    setDraft(String(value));
  }, [value]);

  const commit = () => {
    if (disabled) return;
    const parsed = Number(draft);
    if (Number.isNaN(parsed)) {
      setDraft(String(value));
      return;
    }
    const clamped = Math.min(100, Math.max(0, Math.round(parsed)));
    setDraft(String(clamped));
    if (clamped !== value) {
      onCommit(clamped);
    }
  };

  return (
    <input
      type="number"
      min={0}
      max={100}
      disabled={disabled}
      aria-label={ariaLabel}
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        if (e.key === 'Enter') {
          (e.currentTarget as HTMLInputElement).blur();
        }
      }}
      className="w-20 rounded-lg border border-slate-300 px-2 py-1 text-xs font-mono font-semibold tabular-nums focus:border-brand-700 focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
    />
  );
};

interface RtlControlViewProps {
  config: InstrumentConfig;
  items: AuditItem[];
  isOperatorLpm?: boolean;
  lockedDivision?: string | null;
  onUpdateField: (
    itemId: string,
    field: 'catatanRtl' | 'pic' | 'targetWaktu' | 'statusRtl' | 'evidenceLink' | 'realisasi',
    value: string
  ) => void;
  onUpdatePersentaseTargetAkhir: (itemId: string, value: number | null) => void;
  onUpdateRtmDecision: (
    itemId: string,
    pencapaianTargetAkhir: PencapaianTargetAkhir,
    keputusanRtm: KeputusanRtm
  ) => void;
}

export const RtlControlView: React.FC<RtlControlViewProps> = ({
  config,
  items,
  isOperatorLpm = true,
  lockedDivision = null,
  onUpdateField,
  onUpdatePersentaseTargetAkhir,
  onUpdateRtmDecision,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | StatusRtl>('ALL');
  const [pjFilter, setPjFilter] = useState<string>('ALL');
  const [includeUnmetTargetAkhir, setIncludeUnmetTargetAkhir] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Indicators requiring follow-up control (ATL):
  // 1) Explicitly flagged in RTM as BELUM / TINDAK_LANJUT_PEMENUHAN
  // 2) Or failed cycle target ('Tidak mencapai target')
  // 3) Optionally: 'mencapai target terakreditasi' items not yet marked TERCAPAI at RTM
  const atlItems = useMemo(() => {
    return items.filter((item) => {
      if (item.pencapaianTargetAkhir === 'BELUM') return true;
      if (item.keputusanRtm === 'TINDAK_LANJUT_PEMENUHAN') return true;
      if (item.pencapaianTargetAkhir === 'TERCAPAI') return false;
      if (item.status === 'Tidak mencapai target') return true;
      if (
        includeUnmetTargetAkhir &&
        item.status === 'mencapai target terakreditasi'
      ) {
        return true;
      }
      return false;
    });
  }, [items, includeUnmetTargetAkhir]);

  const counts = useMemo(() => {
    let belumMulai = 0;
    let dalamProses = 0;
    let selesai = 0;
    for (const it of atlItems) {
      if (it.statusRtl === 'Selesai / Berjalan') selesai += 1;
      else if (it.statusRtl === 'Dalam Proses') dalamProses += 1;
      else belumMulai += 1;
    }
    const total = atlItems.length;
    const progressPct = total > 0 ? Math.round((selesai / total) * 100) : 0;
    return { total, belumMulai, dalamProses, selesai, progressPct };
  }, [atlItems]);

  const filteredAtlItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return atlItems.filter((item) => {
      const effectivePj = resolveEffectivePj(item);
      if (statusFilter !== 'ALL' && item.statusRtl !== statusFilter) return false;
      if (pjFilter !== 'ALL' && effectivePj !== pjFilter) return false;
      if (q) {
        const hay = [
          item.code,
          item.groupName,
          item.aspek,
          item.catatanRtl,
          effectivePj,
          item.realisasi,
          item.targetUnggul,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [atlItems, statusFilter, pjFilter, searchQuery]);

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Total Item Pengendalian (ATL)
          </div>
          <div className="text-2xl font-extrabold font-display text-slate-900 tabular-nums">
            {counts.total}
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            Butir pemenuhan &amp; temuan tindak lanjut ({config.codeLabel})
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-rose-700">
            Belum Mulai
          </div>
          <div className="text-2xl font-extrabold font-display text-rose-700 tabular-nums">
            {counts.belumMulai}
          </div>
          <p className="text-xs text-slate-500">
            Menunggu eksekusi oleh PIC unit terkait
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-1">
          <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
            Dalam Proses Perbaikan
          </div>
          <div className="text-2xl font-extrabold font-display text-amber-700 tabular-nums">
            {counts.dalamProses}
          </div>
          <p className="text-xs text-slate-500">
            Sedang ditindaklanjuti &amp; pengumpulan bukti
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
              Selesai / Berjalan (ATL)
            </span>
            <span className="text-lg font-extrabold font-mono text-emerald-700 tabular-nums">
              {counts.progressPct}%
            </span>
          </div>
          <div className="w-full h-2 rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all"
              style={{ width: `${counts.progressPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-600 tabular-nums">
            <strong className="text-emerald-700">{counts.selesai}</strong> dari {counts.total} temuan selesai ditindaklanjuti
          </p>
        </div>
      </section>

      {/* Main ATL Table */}
      <section className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="text-xs font-bold uppercase tracking-wider text-rose-700">
              Audit Tindak Lanjut (ATL) · {config.shortLabel}
            </div>
            <h2 className="text-lg font-bold text-slate-900 font-display mt-0.5">
              Pengendalian Rencana Tindak Lanjut (RTL / ATL) Menuju Target Akhir
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pantau penyelesaian akar masalah, target waktu, PIC, bukti perbaikan Drive, serta verifikasi apakah indikator telah berhasil mencapai Target Akhir (Unggul).
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 px-3 py-2 rounded-xl cursor-pointer shrink-0 no-print">
            <input
              type="checkbox"
              checked={includeUnmetTargetAkhir}
              onChange={(e) => setIncludeUnmetTargetAkhir(e.target.checked)}
              className="rounded text-brand-700"
            />
            Sertakan butir &quot;Terakreditasi (Min)&quot; yang belum capai Target Akhir
          </label>
        </div>

        {/* Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 no-print">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['ALL', ...STATUS_RTL_OPTIONS] as const).map((opt) => {
              const isActive = statusFilter === opt;
              const count =
                opt === 'ALL'
                  ? counts.total
                  : opt === 'Belum Mulai'
                    ? counts.belumMulai
                    : opt === 'Dalam Proses'
                      ? counts.dalamProses
                      : counts.selesai;
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setStatusFilter(opt)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 inline-flex items-center gap-1.5 ${
                    isActive
                      ? 'bg-brand-900 text-white'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  <span>{opt === 'ALL' ? 'Semua Status ATL' : opt}</span>
                  <span className="font-mono text-[11px] tabular-nums opacity-80">
                    {count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full md:w-auto">
            <select
              aria-label="Filter Penanggung Jawab (PJ) ATL"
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
                placeholder="Cari kode temuan, PJ, atau rencana perbaikan..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto table-container">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-900 text-white uppercase tracking-wider text-[11px]">
                <th className="py-3 px-3 font-bold w-24">Kode</th>
                <th className="py-3 px-3 font-bold min-w-[220px]">
                  Uraian Temuan &amp; Target Akhir
                </th>
                <th className="py-3 px-3 font-bold w-40">
                  Capaian &amp; % Target Akhir
                </th>
                <th className="py-3 px-3 font-bold min-w-[230px]">
                  Tindakan Korektif / RTL
                </th>
                <th className="py-3 px-3 font-bold w-56">
                  PJ, Batas Waktu &amp; Status ATL
                </th>
                <th className="py-3 px-3 font-bold min-w-[190px]">
                  Bukti Perbaikan &amp; Verifikasi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredAtlItems.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="py-10 px-4 text-center text-emerald-800 bg-emerald-50/40 font-medium"
                  >
                    <ClipboardList className="w-7 h-7 mx-auto mb-2 text-emerald-600" />
                    Tidak ada item tindak lanjut (ATL) pada filter saat ini.
                  </td>
                </tr>
              ) : (
                filteredAtlItems.map((item) => {
                  const statusMeta = item.status
                    ? STATUS_META[item.status as Exclude<StatusCapaian, ''>]
                    : null;
                  const { value: pct } = getEffectivePersentaseTargetAkhir(item);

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
                        {item.targetSiklus?.trim() && (
                          <div className="text-[11px] text-brand-900">
                            <span className="font-semibold">Target Siklus Ini:</span>{' '}
                            {item.targetSiklus}
                          </div>
                        )}
                        <div className="text-[11px] text-emerald-800">
                          <span className="font-semibold">Target Akhir (Unggul):</span>{' '}
                          {item.targetUnggul}
                        </div>
                        <div className="text-[11px] text-slate-500 italic">
                          Realisasi: {item.realisasi || '-'}
                        </div>
                      </td>

                      <td className="py-3 px-3 space-y-2">
                        {statusMeta && (
                          <div
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-bold border ${statusMeta.bgClass} ${statusMeta.textClass} ${statusMeta.borderClass}`}
                          >
                            <AlertTriangle className="w-3 h-3 shrink-0" />
                            <span>{statusMeta.shortLabel}</span>
                          </div>
                        )}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
                            <span className="text-slate-500">Target Akhir:</span>
                            <strong className="text-slate-900">{pct}%</strong>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                            <div
                              className="h-full bg-amber-500 transition-all"
                              style={{ width: `${pct}%` }}
                            />
                          </div>
                          <InlinePercentField
                            value={pct}
                            disabled={!isOperatorLpm}
                            ariaLabel={`Update % target akhir ATL ${item.code}`}
                            onCommit={(clamped) =>
                              onUpdatePersentaseTargetAkhir(item.id, clamped)
                            }
                          />
                        </div>
                      </td>

                      <td className="py-3 px-3">
                        <InlineTextarea
                          value={item.catatanRtl}
                          ariaLabel={`Tindakan korektif ${item.code}`}
                          placeholder="Tuliskan progres perbaikan & tindakan korektif..."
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
                            ariaLabel={`PJ ATL ${item.code}`}
                            value={resolveEffectivePj(item)}
                            onChange={(val) => onUpdateField(item.id, 'pic', val)}
                          />
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Batas Waktu
                          </span>
                          <InlineField
                            type="date"
                            ariaLabel={`Target waktu ATL ${item.code}`}
                            value={item.targetWaktu || '2027-02-28'}
                            onCommit={(val) =>
                              onUpdateField(item.id, 'targetWaktu', val)
                            }
                          />
                        </div>
                        <div>
                          <span className="block text-[10px] font-semibold text-slate-500 mb-0.5">
                            Status ATL
                          </span>
                          <select
                            aria-label={`Status ATL ${item.code}`}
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

                      <td className="py-3 px-3 space-y-2">
                        <EvidenceFileUploader
                          ariaLabel={`Upload bukti perbaikan ATL ${item.code}`}
                          instrumentId={config.id}
                          cycleId={item.cycleId || 'AKTIF'}
                          itemCode={item.code}
                          value={item.evidenceLink}
                          onCommit={(val) =>
                            onUpdateField(item.id, 'evidenceLink', val)
                          }
                        />
                        {isOperatorLpm && (
                          <button
                            type="button"
                            onClick={() => {
                              onUpdateField(item.id, 'statusRtl', 'Selesai / Berjalan');
                              onUpdatePersentaseTargetAkhir(item.id, 100);
                              onUpdateRtmDecision(
                                item.id,
                                'TERCAPAI',
                                'DIPERTAHANKAN'
                              );
                            }}
                            className="w-full inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-[11px] font-semibold transition cursor-pointer whitespace-nowrap no-print"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            Tandai Selesai &amp; Capai Target Akhir
                          </button>
                        )}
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
