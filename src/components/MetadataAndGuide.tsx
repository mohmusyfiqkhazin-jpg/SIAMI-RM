import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Building2,
  CalendarPlus,
  Check,
  CheckSquare,
  Globe,
  Languages,
  ListFilter,
  RotateCcw,
  Save,
  Scale,
  Search,
  Square,
  Trash2,
} from 'lucide-react';
import {
  DEFAULT_CYCLE_ID,
  PJ_OPTIONS,
  STATUS_DOKUMEN_OPTIONS,
  STATUS_META,
  resolveEffectivePj,
} from '../data/instruments';
import { PjSelect } from './PjSelect';
import {
  AuditItem,
  AuditSession,
  InstrumentConfig,
  StatusCapaian,
  StatusDokumen,
} from '../types';

export interface CycleSummaryEntry {
  cycleId: string;
  session: AuditSession;
  totalCount: number;
  selectedCount: number;
}

interface MetadataAndGuideProps {
  config: InstrumentConfig;
  session: AuditSession;
  activeCycleId: string;
  cycles: CycleSummaryEntry[];
  cycleItems: AuditItem[];
  isSaving: boolean;
  canDeleteCycles: boolean;
  onSelectCycle: (cycleId: string, setAsActiveInDb?: boolean) => Promise<void>;
  onOpenNewCycleModal: () => void;
  onRequestDeleteCycle: (entry: CycleSummaryEntry) => void;
  onRequestDeleteAllCycles: () => void;
  onRestoreDefaultCycle: () => Promise<void>;
  onSaveIndicatorScope: (
    updates: Array<{ id: string; isAudited: boolean; targetSiklus: string; pic: string }>
  ) => Promise<void>;
  onSaveSession: (updates: Partial<AuditSession>) => Promise<void>;
}

export const MetadataAndGuide: React.FC<MetadataAndGuideProps> = ({
  config,
  session,
  activeCycleId,
  cycles,
  cycleItems,
  isSaving,
  canDeleteCycles,
  onSelectCycle,
  onOpenNewCycleModal,
  onRequestDeleteCycle,
  onRequestDeleteAllCycles,
  onRestoreDefaultCycle,
  onSaveIndicatorScope,
  onSaveSession,
}) => {
  // Metadata form state
  const [tahunAkademik, setTahunAkademik] = useState(session.tahunAkademik);
  const [tanggalAudit, setTanggalAudit] = useState(session.tanggalAudit);
  const [ketuaAuditor, setKetuaAuditor] = useState(session.ketuaAuditor);
  const [anggotaAuditor, setAnggotaAuditor] = useState(session.anggotaAuditor);
  const [kaprodiAuditee, setKaprodiAuditee] = useState(session.kaprodiAuditee);
  const [statusDokumen, setStatusDokumen] = useState<StatusDokumen>(
    session.statusDokumen
  );

  useEffect(() => {
    setTahunAkademik(session.tahunAkademik);
    setTanggalAudit(session.tanggalAudit);
    setKetuaAuditor(session.ketuaAuditor);
    setAnggotaAuditor(session.anggotaAuditor);
    setKaprodiAuditee(session.kaprodiAuditee);
    setStatusDokumen(session.statusDokumen);
  }, [session]);

  // Indicator scoping & phased cycle target draft state
  const [draftScopeMap, setDraftScopeMap] = useState<Record<string, boolean>>({});
  const [draftTargetsMap, setDraftTargetsMap] = useState<Record<string, string>>({});
  const [draftPicMap, setDraftPicMap] = useState<Record<string, string>>({});
  const [scopeSearch, setScopeSearch] = useState('');
  const [scopeGroupFilter, setScopeGroupFilter] = useState('ALL');
  const [scopePjFilter, setScopePjFilter] = useState('ALL');
  const [scopeModeFilter, setScopeModeFilter] = useState<'ALL' | 'SELECTED' | 'EXCLUDED'>('ALL');

  useEffect(() => {
    const initialScope: Record<string, boolean> = {};
    const initialTargets: Record<string, string> = {};
    const initialPics: Record<string, string> = {};
    for (const item of cycleItems) {
      initialScope[item.id] = item.isAudited !== false;
      initialTargets[item.id] = item.targetSiklus || '';
      initialPics[item.id] = resolveEffectivePj(item);
    }
    setDraftScopeMap(initialScope);
    setDraftTargetsMap(initialTargets);
    setDraftPicMap(initialPics);
  }, [cycleItems, activeCycleId]);

  const pendingChanges = useMemo(() => {
    const diffs: Array<{ id: string; isAudited: boolean; targetSiklus: string; pic: string }> = [];
    for (const item of cycleItems) {
      const committedAudited = item.isAudited !== false;
      const draftAudited = draftScopeMap[item.id] ?? committedAudited;
      const committedTarget = (item.targetSiklus || '').trim();
      const draftTarget = (draftTargetsMap[item.id] ?? (item.targetSiklus || '')).trim();
      const committedPic = resolveEffectivePj(item);
      const draftPic = (draftPicMap[item.id] ?? committedPic).trim();

      if (
        draftAudited !== committedAudited ||
        draftTarget !== committedTarget ||
        draftPic !== committedPic
      ) {
        diffs.push({
          id: item.id,
          isAudited: draftAudited,
          targetSiklus: draftTarget.slice(0, 1000),
          pic: (draftPic || committedPic).slice(0, 200),
        });
      }
    }
    return diffs;
  }, [cycleItems, draftScopeMap, draftTargetsMap, draftPicMap]);

  const selectedCount = useMemo(() => {
    return cycleItems.reduce((acc, item) => {
      const val = draftScopeMap[item.id] ?? item.isAudited !== false;
      return val ? acc + 1 : acc;
    }, 0);
  }, [cycleItems, draftScopeMap]);

  const phasedTargetsCount = useMemo(() => {
    return cycleItems.reduce((acc, item) => {
      const isSelected = draftScopeMap[item.id] ?? item.isAudited !== false;
      const targetVal = (draftTargetsMap[item.id] ?? (item.targetSiklus || '')).trim();
      return isSelected && targetVal.length > 0 ? acc + 1 : acc;
    }, 0);
  }, [cycleItems, draftScopeMap, draftTargetsMap]);

  const filteredScopeItems = useMemo(() => {
    const q = scopeSearch.trim().toLowerCase();
    return cycleItems.filter((item) => {
      const isSelected = draftScopeMap[item.id] ?? item.isAudited !== false;
      const currentPic = draftPicMap[item.id] ?? resolveEffectivePj(item);
      if (scopeGroupFilter !== 'ALL' && item.groupId !== scopeGroupFilter) {
        return false;
      }
      if (scopePjFilter !== 'ALL' && currentPic !== scopePjFilter) {
        return false;
      }
      if (scopeModeFilter === 'SELECTED' && !isSelected) return false;
      if (scopeModeFilter === 'EXCLUDED' && isSelected) return false;
      if (q) {
        const hay = [
          item.code,
          item.groupName,
          item.indikatorJudul,
          item.aspek,
          item.sumberData,
          item.targetUnggul,
          draftTargetsMap[item.id] ?? item.targetSiklus ?? '',
          currentPic,
        ]
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    cycleItems,
    draftScopeMap,
    draftTargetsMap,
    draftPicMap,
    scopeGroupFilter,
    scopePjFilter,
    scopeModeFilter,
    scopeSearch,
  ]);

  const handleToggleItem = (id: string) => {
    setDraftScopeMap((prev) => ({
      ...prev,
      [id]: !(prev[id] ?? true),
    }));
  };

  const handleChangeDraftTarget = (id: string, val: string) => {
    setDraftTargetsMap((prev) => ({
      ...prev,
      [id]: val.slice(0, 1000),
    }));
  };

  const handleSelectAll = (value: boolean) => {
    const next: Record<string, boolean> = {};
    for (const item of cycleItems) {
      next[item.id] = value;
    }
    setDraftScopeMap(next);
  };

  const handleSelectOnlyFindings = () => {
    const next: Record<string, boolean> = {};
    for (const item of cycleItems) {
      next[item.id] =
        item.status === 'Tidak mencapai target' ||
        item.status === '' ||
        item.status === 'mencapai target terakreditasi';
    }
    setDraftScopeMap(next);
  };

  const handleToggleGroup = (groupId: string) => {
    const groupItems = cycleItems.filter((it) => it.groupId === groupId);
    const allSelected =
      groupItems.length > 0 &&
      groupItems.every((it) => draftScopeMap[it.id] ?? it.isAudited !== false);
    setDraftScopeMap((prev) => {
      const next = { ...prev };
      for (const it of groupItems) {
        next[it.id] = !allSelected;
      }
      return next;
    });
  };

  const handleResetDraftScope = () => {
    const resetScope: Record<string, boolean> = {};
    const resetTargets: Record<string, string> = {};
    const resetPics: Record<string, string> = {};
    for (const item of cycleItems) {
      resetScope[item.id] = item.isAudited !== false;
      resetTargets[item.id] = item.targetSiklus || '';
      resetPics[item.id] = resolveEffectivePj(item);
    }
    setDraftScopeMap(resetScope);
    setDraftTargetsMap(resetTargets);
    setDraftPicMap(resetPics);
  };

  const handleCommitScope = async () => {
    if (pendingChanges.length === 0) return;
    await onSaveIndicatorScope(pendingChanges);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSaveSession({
      tahunAkademik: tahunAkademik.trim() || session.tahunAkademik,
      tanggalAudit: tanggalAudit || session.tanggalAudit,
      ketuaAuditor: ketuaAuditor.trim() || session.ketuaAuditor,
      anggotaAuditor: anggotaAuditor.trim(),
      kaprodiAuditee: kaprodiAuditee.trim() || session.kaprodiAuditee,
      statusDokumen,
    });
  };

  return (
    <div className="space-y-6">
      {/* 1. Manajemen Siklus Audit */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-display">
              Pengaturan Siklus Audit — {config.shortLabel}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Buat siklus baru atau pilih siklus aktif, lalu tentukan indikator yang masuk dalam lingkup audit pada siklus tersebut.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {canDeleteCycles && cycles.length > 0 && (
              <button
                type="button"
                disabled={isSaving}
                onClick={onRequestDeleteAllCycles}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Hapus Siklus yang Ada
              </button>
            )}
            <button
              type="button"
              disabled={isSaving}
              onClick={onOpenNewCycleModal}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
            >
              <CalendarPlus className="w-4 h-4 text-gold-400" />
              Buat Siklus Audit Baru
            </button>
          </div>
        </div>

        {cycles.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 p-8 text-center space-y-3">
            <div className="text-sm font-bold text-slate-900">
              Belum ada siklus audit aktif untuk {config.shortLabel}
            </div>
            <p className="text-xs text-slate-600 max-w-lg mx-auto leading-relaxed">
              Seluruh siklus sebelumnya telah dihapus. Klik <strong>Buat Siklus Audit Baru</strong> untuk membuat siklus baru sesuai tahun akademik dan memilih indikator yang akan diaudit.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                disabled={isSaving}
                onClick={onOpenNewCycleModal}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <CalendarPlus className="w-4 h-4 text-gold-400" />
                Buat Siklus Audit Baru
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void onRestoreDefaultCycle()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Muat Siklus Template Awal
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {cycles.map((entry) => {
              const isCurrent = entry.cycleId === activeCycleId;
              return (
                <div
                  key={entry.session.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition ${
                    isCurrent
                      ? 'border-brand-700 bg-brand-50/50'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-slate-900 leading-snug">
                        {entry.session.tahunAkademik}
                      </h3>
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-brand-800 shrink-0">
                          <Check className="w-3.5 h-3.5" />
                          Aktif
                        </span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 space-y-0.5">
                      <div>
                        Tanggal: <span className="font-mono tabular-nums text-slate-700">{entry.session.tanggalAudit}</span>
                      </div>
                      <div>
                        Tahap: <span className="font-semibold text-slate-700">{entry.session.statusDokumen}</span>
                      </div>
                      <div>
                        Lingkup Indikator:{' '}
                        <span className="font-mono font-bold tabular-nums text-brand-900">
                          {entry.selectedCount}/{entry.totalCount}
                        </span>{' '}
                        butir diaudit
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-slate-400 truncate">
                      {entry.cycleId === DEFAULT_CYCLE_ID ? 'Siklus Dasar' : entry.cycleId}
                    </span>
                    <div className="flex items-center gap-1.5 shrink-0">
                      {canDeleteCycles && (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => onRequestDeleteCycle(entry)}
                          title={`Hapus siklus ${entry.session.tahunAkademik}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 text-[11px] font-semibold transition cursor-pointer whitespace-nowrap disabled:opacity-50"
                        >
                          <Trash2 className="w-3 h-3" />
                          Hapus
                        </button>
                      )}
                      {isCurrent ? (
                        <span className="text-[11px] font-semibold text-brand-700 px-1">
                          Sedang Dibuka
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={isSaving}
                          onClick={() => void onSelectCycle(entry.cycleId, true)}
                          className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                        >
                          Aktifkan
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {cycles.length > 0 && (
        <>
          {/* 2. Pemilihan Indikator & Target Bertahap Siklus Aktif */}
          <section className="bg-white rounded-2xl p-6 border border-slate-200 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-brand-700 uppercase tracking-wider">
              <ListFilter className="w-4 h-4" />
              Lingkup &amp; Target Bertahap · {session.tahunAkademik}
            </div>
            <h2 className="text-lg font-bold text-slate-900 font-display mt-0.5">
              Pilih Indikator &amp; Tentukan Target Siklus Ini
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Centang indikator yang diaudit dan tetapkan target bertahap siklus ini (target akhir setiap indikator adalah Target Unggul). Kosongkan target bertahap jika langsung mengacu Target Akhir Unggul.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-xs font-mono font-bold tabular-nums text-slate-900">
              {selectedCount}/{cycleItems.length} dipilih · {phasedTargetsCount} target bertahap
            </div>
            {pendingChanges.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={handleResetDraftScope}
                  className="px-3 py-2 rounded-xl border border-slate-300 text-slate-700 text-xs font-semibold hover:bg-slate-50 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Batalkan
                </button>
                <button
                  type="button"
                  disabled={isSaving}
                  onClick={() => void handleCommitScope()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-50"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSaving
                    ? 'Menyimpan...'
                    : `Simpan Perubahan (${pendingChanges.length})`}
                </button>
              </>
            )}
          </div>
        </div>

        {/* Bulk Presets & Per-Group Quick Toggle */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="text-slate-500 font-semibold mr-1">Pilihan Cepat:</span>
              <button
                type="button"
                onClick={() => handleSelectAll(true)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold cursor-pointer whitespace-nowrap"
              >
                Pilih Semua ({cycleItems.length})
              </button>
              <button
                type="button"
                onClick={() => handleSelectAll(false)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-800 font-semibold cursor-pointer whitespace-nowrap"
              >
                Kosongkan Semua (0)
              </button>
              <button
                type="button"
                onClick={handleSelectOnlyFindings}
                className="px-2.5 py-1.5 rounded-lg border border-amber-200 bg-amber-50 hover:bg-amber-100 text-amber-900 font-semibold cursor-pointer whitespace-nowrap"
              >
                Prioritas Temuan / Terakreditasi Min
              </button>
            </div>
          </div>

          {/* Per-Group Toggle Row */}
          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
            <span className="text-[11px] font-semibold text-slate-500 self-center mr-1">
              Toggle per {config.groupLabelSingular}:
            </span>
            {config.groups.map((grp) => {
              const gItems = cycleItems.filter((it) => it.groupId === grp.id);
              const gSelected = gItems.filter(
                (it) => draftScopeMap[it.id] ?? it.isAudited !== false
              ).length;
              const isAll = gItems.length > 0 && gSelected === gItems.length;
              const isPartial = gSelected > 0 && gSelected < gItems.length;
              return (
                <button
                  key={grp.id}
                  type="button"
                  onClick={() => handleToggleGroup(grp.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition cursor-pointer inline-flex items-center gap-1.5 whitespace-nowrap ${
                    isAll
                      ? 'bg-brand-900 text-white border-brand-900'
                      : isPartial
                        ? 'bg-brand-50 text-brand-900 border-brand-300'
                        : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <span>
                    {config.id === 'LAMDIK_PBA'
                      ? `${grp.id}: ${grp.name.split('(')[0].trim()}`
                      : grp.name}
                  </span>
                  <span className="font-mono tabular-nums opacity-85">
                    {gSelected}/{gItems.length}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Search & Filter Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1 text-xs">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={scopeSearch}
                onChange={(e) => setScopeSearch(e.target.value)}
                placeholder="Cari kode, aspek, atau PJ..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700"
              />
            </div>

            <select
              value={scopeGroupFilter}
              onChange={(e) => setScopeGroupFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:border-brand-700"
            >
              <option value="ALL">Semua {config.groupLabelPlural}</option>
              {config.groups.map((grp) => (
                <option key={grp.id} value={grp.id}>
                  {config.id === 'LAMDIK_PBA' ? `${grp.code}: ${grp.name}` : grp.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter Penanggung Jawab (PJ) Siklus"
              value={scopePjFilter}
              onChange={(e) => setScopePjFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:border-brand-700"
            >
              <option value="ALL">Semua PJ Unit</option>
              {PJ_OPTIONS.map((pj) => (
                <option key={pj} value={pj}>
                  {pj}
                </option>
              ))}
            </select>

            <select
              value={scopeModeFilter}
              onChange={(e) =>
                setScopeModeFilter(e.target.value as 'ALL' | 'SELECTED' | 'EXCLUDED')
              }
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white font-medium text-slate-700 focus:outline-none focus:border-brand-700"
            >
              <option value="ALL">Semua Status Pilihan ({cycleItems.length})</option>
              <option value="SELECTED">Masuk Lingkup / Diaudit ({selectedCount})</option>
              <option value="EXCLUDED">
                Tidak Diaudit Siklus Ini ({cycleItems.length - selectedCount})
              </option>
            </select>
          </div>
        </div>

        {/* Checklist & Gradual Target Table */}
        <div className="border border-slate-200 rounded-xl overflow-hidden">
          <div className="max-h-[480px] overflow-y-auto overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 z-10 bg-slate-900 text-white uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-2.5 px-3 w-12 text-center">Audit</th>
                  <th className="py-2.5 px-3 w-28">Kode</th>
                  <th className="py-2.5 px-3 min-w-[240px]">
                    Indikator &amp; Target Akhir (Unggul)
                  </th>
                  <th className="py-2.5 px-3 w-52">
                    Penanggung Jawab (PJ)
                  </th>
                  <th className="py-2.5 px-3 min-w-[240px]">
                    Target Siklus Ini (Bertahap)
                  </th>
                  <th className="py-2.5 px-3 w-36">Status Saat Ini</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                {filteredScopeItems.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                      Tidak ada indikator yang sesuai filter pencarian.
                    </td>
                  </tr>
                ) : (
                  filteredScopeItems.map((item) => {
                    const isChecked = draftScopeMap[item.id] ?? item.isAudited !== false;
                    const draftTarget =
                      draftTargetsMap[item.id] ?? (item.targetSiklus || '');
                    const statusStyle = item.status
                      ? STATUS_META[item.status as Exclude<StatusCapaian, ''>]
                      : null;

                    return (
                      <tr
                        key={item.id}
                        onClick={() => handleToggleItem(item.id)}
                        className={`cursor-pointer align-top transition ${
                          isChecked
                            ? 'bg-white hover:bg-brand-50/35'
                            : 'bg-slate-50/70 text-slate-400 hover:bg-slate-100/70'
                        }`}
                      >
                        <td className="py-3 px-3 text-center">
                          <span className="inline-flex items-center justify-center text-brand-800 mt-0.5">
                            {isChecked ? (
                              <CheckSquare className="w-4 h-4 text-brand-700" />
                            ) : (
                              <Square className="w-4 h-4 text-slate-300" />
                            )}
                          </span>
                        </td>
                        <td className="py-3 px-3 space-y-1">
                          <div className="font-mono font-bold tabular-nums whitespace-nowrap">
                            {item.code}
                          </div>
                          <div className="text-[10px] text-slate-500 font-medium leading-snug">
                            {config.id === 'LAMDIK_PBA' ? item.groupName : item.groupId}
                          </div>
                        </td>
                        <td className="py-3 px-3 space-y-1.5">
                          {config.id !== 'LAMDIK_PBA' && (
                            <div
                              className={`font-bold leading-snug ${
                                isChecked ? 'text-slate-900' : 'text-slate-500'
                              }`}
                            >
                              {item.indikatorJudul}
                            </div>
                          )}
                          <div
                            className={`leading-snug ${
                              isChecked ? 'text-slate-700' : 'text-slate-400'
                            }`}
                          >
                            {item.aspek}
                          </div>
                          <div
                            className={`text-[11px] rounded-lg px-2.5 py-1.5 border ${
                              isChecked
                                ? 'bg-emerald-50/60 border-emerald-200/80 text-emerald-950'
                                : 'bg-slate-100/70 border-slate-200 text-slate-400'
                            }`}
                          >
                            <span className="font-bold">Target Akhir (Unggul):</span>{' '}
                            {item.targetUnggul}
                          </div>
                        </td>
                        <td
                          className="py-3 px-3 cursor-default"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <PjSelect
                            compact
                            ariaLabel={`PJ siklus ${item.code}`}
                            value={draftPicMap[item.id] ?? resolveEffectivePj(item)}
                            onClick={(e) => e.stopPropagation()}
                            onChange={(val) =>
                              setDraftPicMap((prev) => ({
                                ...prev,
                                [item.id]: val,
                              }))
                            }
                          />
                        </td>
                        <td
                          className="py-3 px-3 cursor-default"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <textarea
                            rows={2}
                            maxLength={1000}
                            aria-label={`Target bertahap ${item.code}`}
                            value={draftTarget}
                            onChange={(e) =>
                              handleChangeDraftTarget(item.id, e.target.value)
                            }
                            placeholder={
                              isChecked
                                ? 'Contoh: Tahun ini 3 publikasi (target akhir 5). Kosong = ikut Target Akhir.'
                                : 'Centang indikator untuk menargetkan di siklus ini...'
                            }
                            className={`w-full rounded-xl border px-2.5 py-2 text-xs leading-snug focus:outline-none focus:border-brand-700 ${
                              isChecked
                                ? 'bg-white border-slate-300 text-slate-900'
                                : 'bg-slate-100 border-slate-200 text-slate-500'
                            }`}
                          />
                        </td>
                        <td className="py-3 px-3 text-[11px] font-semibold">
                          {statusStyle ? (
                            <span className={isChecked ? statusStyle.textClass : 'text-slate-400'}>
                              {statusStyle.shortLabel}
                            </span>
                          ) : (
                            <span className="text-slate-400">Belum diisi</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {pendingChanges.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-200 bg-amber-50/70 border border-amber-200 rounded-xl px-4 py-3 text-xs">
            <span className="font-semibold text-amber-950">
              Ada {pendingChanges.length} perubahan lingkup / target bertahap siklus yang belum disimpan ke Firestore.
            </span>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                disabled={isSaving}
                onClick={handleResetDraftScope}
                className="px-3 py-1.5 rounded-lg border border-amber-300 bg-white text-amber-900 font-semibold hover:bg-amber-50 cursor-pointer"
              >
                Batalkan
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleCommitScope()}
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-brand-900 hover:bg-brand-800 text-white font-semibold cursor-pointer disabled:opacity-50"
              >
                <Save className="w-3.5 h-3.5" />
                {isSaving ? 'Menyimpan...' : 'Simpan Lingkup & Target Siklus'}
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 3. Editable Audit Session Metadata */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900 font-display">
              Metadata Siklus Audit — {config.shortLabel}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Perubahan metadata disimpan ke Firestore dan langsung tercermin pada header kerja serta Lembar Pengesahan RTM.
            </p>
          </div>
          <span className="text-xs font-semibold text-brand-700">
            Unit: {config.unitName}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Tahun Akademik / Siklus
              </label>
              <input
                type="text"
                maxLength={120}
                value={tahunAkademik}
                onChange={(e) => setTahunAkademik(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-medium focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Tanggal Audit Lapangan
              </label>
              <input
                type="date"
                value={tanggalAudit}
                onChange={(e) => setTanggalAudit(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-medium focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Status Dokumen Audit
              </label>
              <select
                value={statusDokumen}
                onChange={(e) => setStatusDokumen(e.target.value as StatusDokumen)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-slate-900 font-semibold focus:border-brand-700 focus:outline-none"
              >
                {STATUS_DOKUMEN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Ketua Tim Auditor Internal
              </label>
              <input
                type="text"
                maxLength={150}
                value={ketuaAuditor}
                onChange={(e) => setKetuaAuditor(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-medium focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Anggota Tim Auditor
              </label>
              <input
                type="text"
                maxLength={250}
                value={anggotaAuditor}
                onChange={(e) => setAnggotaAuditor(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-medium focus:border-brand-700 focus:outline-none"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1.5">
                Auditee / Pimpinan Unit ({config.id === 'IAPT' ? 'Institusi' : 'Kaprodi'})
              </label>
              <input
                type="text"
                maxLength={150}
                value={kaprodiAuditee}
                onChange={(e) => setKaprodiAuditee(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-slate-900 font-medium focus:border-brand-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSaving}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {isSaving ? 'Menyimpan Metadata...' : 'Simpan Metadata Siklus'}
            </button>
          </div>
        </form>
      </section>
        </>
      )}

      {/* 4. Architecture Overview & Google Sites Guide */}
      <section className="bg-white rounded-2xl p-6 border border-slate-200 space-y-5">
        <div className="border-b border-slate-200 pb-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold text-brand-700 uppercase tracking-wider mb-1">
            <BookOpen className="w-4 h-4" />
            Arsitektur Integrasi 3 Instrumen AMI STAIIS
          </div>
          <h2 className="text-lg font-bold text-slate-900 font-display">
            Penyelarasan Sistem AMI Terpadu LPM STAI Imam Syafi&apos;i Cianjur
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-1">
            Ketiga ruang audit (AMI STAI, AMI Kinerja Prodi ASH, dan AMI Kinerja Prodi PBA) disatukan dalam satu alur kerja PPEPP dengan skala 4 status baku, sinkronisasi Firestore real-time, dan Lembar Pengesahan RTM resmi.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="font-bold text-brand-900 flex items-center gap-2 text-sm">
              <Building2 className="w-4 h-4 text-brand-700" />
              1. AMI STAI
            </div>
            <p className="text-slate-600 leading-relaxed">
              Mengacu Lampiran 3c PerBAN-PT No. 35 Tahun 2025 dengan <strong>6 Klaster Evaluasi Mutu</strong> (Budaya Mutu, Relevansi Pendidikan, Penelitian, PkM, Akuntabilitas, Diferensiasi Misi) untuk evaluasi kinerja tingkat institusi.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="font-bold text-brand-900 flex items-center gap-2 text-sm">
              <Scale className="w-4 h-4 text-brand-700" />
              2. AMI Kinerja Prodi ASH
            </div>
            <p className="text-slate-600 leading-relaxed">
              Mengacu Lampiran 3g PerBAN-PT No. 36 Tahun 2025 dengan <strong>6 Klaster Kinerja Prodi</strong> yang disesuaikan untuk Prodi S1 Ahwal Al-Syakhshiyyah (Hukum Keluarga Islam).
            </p>
          </div>

          <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1.5">
            <div className="font-bold text-brand-900 flex items-center gap-2 text-sm">
              <Languages className="w-4 h-4 text-brand-700" />
              3. AMI Kinerja Prodi PBA
            </div>
            <p className="text-slate-700 leading-relaxed">
              Menggunakan <strong>9 Kriteria Kinerja Prodi PBA</strong>, dilengkapi rujukan DKPS, pengendalian problematika{' '}
              <span className="arabic-text font-bold">(السيطرة على الاشكاليات)</span>, proyeksi skor 0–4.00, dan alur RTL RTM terpadu.
            </p>
          </div>
        </div>

        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-xs text-amber-950 space-y-2">
          <h3 className="font-bold text-sm flex items-center gap-2">
            <Globe className="w-4 h-4 text-amber-700" />
            Panduan Pengarsipan &amp; Integrasi Portal LPM (Google Drive &amp; Sites)
          </h3>
          <ol className="list-decimal list-inside space-y-1.5 leading-relaxed">
            <li>
              Tentukan atau buat siklus audit pada tab <strong>Siklus &amp; Panduan</strong>, lalu pilih indikator yang masuk lingkup audit siklus tersebut.
            </li>
            <li>
              Pada setiap butir di <strong>Lembar Kerja Audit</strong>, tempelkan tautan folder/dokumen bukti Google Drive agar auditor dan asesor dapat memverifikasi dokumen dengan satu klik.
            </li>
            <li>
              Gunakan tombol <strong>Ekspor CSV</strong> untuk mengarsipkan rekapitulasi indikator lingkup siklus aktif ke folder Google Drive <em>&quot;Audit Mutu Internal (AMI)&quot;</em>.
            </li>
            <li>
              Gunakan tombol <strong>Cetak / PDF</strong> pada tab <strong>Temuan &amp; RTL RTM</strong> untuk mencetak Berita Acara beserta Lembar Pengesahan 4 Pimpinan STAI Imam Syafi&apos;i Cianjur.
            </li>
          </ol>
        </div>
      </section>
    </div>
  );
};
