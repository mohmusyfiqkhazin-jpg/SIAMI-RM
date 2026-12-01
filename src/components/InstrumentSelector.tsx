import React from 'react';
import {
  ArrowRight,
  Award,
  Building2,
  FileSpreadsheet,
  Languages,
  LogOut,
  Scale,
  Users,
} from 'lucide-react';
import {
  INSTRUMENT_CONFIGS,
  INSTRUMENT_ORDER,
  getEffectivePersentaseTargetAkhir,
} from '../data/instruments';
import {
  getRiskScoreMeta,
} from '../data/riskManagement';
import {
  AuditItem,
  AuditSession,
  InstrumentId,
  RiskItem,
  UserProfile,
} from '../types';

export interface InstrumentCardSummary {
  instrumentId: InstrumentId;
  session: AuditSession;
  totalItemsCount: number;
  scopedItems: AuditItem[];
  riskItems?: RiskItem[];
}

interface InstrumentSelectorProps {
  userProfile: UserProfile | null;
  userDisplayName: string;
  summaries: InstrumentCardSummary[];
  isLoadingData: boolean;
  isOperatorLpm?: boolean;
  lockedDivision?: string | null;
  pendingUsersCount?: number;
  onSelectInstrument: (instrumentId: InstrumentId) => void;
  onOpenTargetAkhirExport: () => void;
  onOpenAccessManagement?: () => void;
  onSignOut: () => void;
}

const INSTRUMENT_ICON: Record<InstrumentId, React.ReactNode> = {
  IAPT: <Building2 className="w-5 h-5" />,
  IAPTS: <Scale className="w-5 h-5" />,
  LAMDIK_PBA: <Languages className="w-5 h-5" />,
};

export const InstrumentSelector: React.FC<InstrumentSelectorProps> = ({
  userProfile,
  userDisplayName,
  summaries,
  isLoadingData,
  isOperatorLpm = false,
  lockedDivision = null,
  pendingUsersCount = 0,
  onSelectInstrument,
  onOpenTargetAkhirExport,
  onOpenAccessManagement,
  onSignOut,
}) => {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Top Bar */}
      <header className="bg-brand-950 text-white border-b border-brand-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-gold-400 shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold font-display tracking-tight text-white truncate">
                SI-AMI Terpadu STAIIS
              </div>
              <div className="text-[11px] text-emerald-200/85 truncate">
                Lembaga Penjaminan Mutu (LPM) · STAI Imam Syafi&apos;i Cianjur
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isOperatorLpm && onOpenAccessManagement && (
              <button
                type="button"
                onClick={onOpenAccessManagement}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-500 hover:bg-gold-400 text-slate-950 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Akses Bagian</span>
                {pendingUsersCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-rose-600 text-white text-[10px] font-mono tabular-nums">
                    {pendingUsersCount}
                  </span>
                )}
              </button>
            )}
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-white max-w-[180px] truncate">
                {userProfile?.name || userDisplayName}
              </div>
              <div className="text-[11px] text-emerald-200/80 font-mono">
                {isOperatorLpm
                  ? 'Operator LPM (Akses Penuh)'
                  : lockedDivision
                    ? `Bagian: ${lockedDivision}`
                    : userProfile?.role || 'AUDITEE'}
              </div>
            </div>
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-100 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </div>
      </header>

      {/* Main Instrument Selection Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="space-y-1.5 max-w-3xl">
            <div className="text-xs font-bold uppercase tracking-wider text-brand-700">
              Pemilihan Ruang Kerja Audit Mutu Internal
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display tracking-tight">
              Pilih Ruang Audit (AMI STAI · AMI Kinerja Prodi ASH · AMI Kinerja Prodi PBA)
            </h1>
            <p className="text-sm text-slate-600">
              {lockedDivision
                ? `Anda masuk sebagai penanggung jawab ${lockedDivision}. Data audit, risiko, evaluasi RTM, ATL, dan peningkatan mutu ditampilkan khusus untuk indikator bagian Anda.`
                : 'Silakan pilih ruang kerja audit untuk mengelola indikator siklus audit, manajemen risiko, evaluasi ketercapaian, rapat tinjauan manajemen (RTM), pengendalian RTL/ATL, serta peningkatan mutu.'}
            </p>
          </div>

          <button
            type="button"
            disabled={isLoadingData}
            onClick={onOpenTargetAkhirExport}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-800 hover:bg-emerald-700 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <FileSpreadsheet className="w-4 h-4 text-gold-400" />
            {lockedDivision ? `Ekspor Target Akhir (${lockedDivision})` : 'Ekspor Semua Data Sesuai Target Akhir'}
          </button>
        </div>

        {isLoadingData ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-sm font-medium text-slate-600">
            Menyiapkan data 3 instrumen AMI dari Firestore...
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-stretch">
            {INSTRUMENT_ORDER.map((instId) => {
              const cfg = INSTRUMENT_CONFIGS[instId];
              const summary = summaries.find((s) => s.instrumentId === instId);
              const scoped = summary?.scopedItems || [];
              const totalCount = summary?.totalItemsCount ?? 0;
              const filledCount = scoped.filter((it) => it.status !== '').length;
              const pctSum = scoped.reduce(
                (acc, it) => acc + getEffectivePersentaseTargetAkhir(it).value,
                0
              );
              const avgPct =
                scoped.length > 0 ? Math.round(pctSum / scoped.length) : 0;
              const findingsCount = scoped.filter((it) =>
                it.pencapaianTargetAkhir
                  ? it.pencapaianTargetAkhir === 'BELUM'
                  : it.status === 'Tidak mencapai target'
              ).length;
              const instRisks = summary?.riskItems || [];
              const highRiskCount = instRisks.filter((r) => {
                const lvl = getRiskScoreMeta(r.kemungkinan, r.dampak).level;
                return lvl === 'Ekstrem' || lvl === 'Tinggi';
              }).length;

              return (
                <div
                  key={instId}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-brand-700 transition p-6 flex flex-col justify-between gap-6"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-brand-900 text-gold-400 flex items-center justify-center shrink-0">
                          {INSTRUMENT_ICON[instId]}
                        </div>
                        <div>
                          <div className="text-xs font-medium text-brand-700">
                            {instId === 'IAPT'
                              ? 'Tingkat Institusi'
                              : 'Tingkat Program Studi'}
                          </div>
                          <h2 className="text-lg font-extrabold text-slate-900 font-display leading-snug">
                            {cfg.shortLabel}
                          </h2>
                        </div>
                      </div>
                    </div>

                    <div className="text-xs text-slate-600 space-y-1">
                      <div className="font-semibold text-slate-800">{cfg.unitName}</div>
                      <div>{cfg.regulasi}</div>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed">
                      {cfg.summaryText}
                    </p>

                    <div className="pt-3 border-t border-slate-100 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Siklus Aktif</span>
                        <span className="font-semibold text-slate-900 text-right">
                          {summary?.session.tahunAkademik || '-'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Lingkup Audit</span>
                        <span className="font-mono font-bold text-slate-900 tabular-nums">
                          {scoped.length}/{totalCount} butir
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Progres Penilaian</span>
                        <span className="font-mono font-semibold text-slate-800 tabular-nums">
                          {filledCount}/{scoped.length} terisi
                        </span>
                      </div>
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-slate-500">Rata-rata Target Akhir</span>
                          <span className="font-mono font-bold text-brand-900 tabular-nums">
                            {avgPct}%
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full bg-brand-700 transition-all"
                            style={{ width: `${avgPct}%` }}
                          />
                        </div>
                      </div>
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span className="text-slate-500">Temuan / Pemenuhan ATL</span>
                        <span className="font-mono font-bold text-rose-700 tabular-nums">
                          {findingsCount} butir
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-slate-500">Register Risiko</span>
                        <span className="font-mono font-bold text-slate-800 tabular-nums">
                          {instRisks.length} risiko ({highRiskCount} tinggi/ekstrem)
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectInstrument(instId)}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
                  >
                    Masuk {cfg.shortLabel}
                    <ArrowRight className="w-4 h-4 text-gold-400" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-4 px-4 sm:px-6 lg:px-8 text-center text-xs text-slate-500">
        &copy; 2026 Lembaga Penjaminan Mutu (LPM) · STAI Imam Syafi&apos;i Cianjur
      </footer>
    </div>
  );
};
