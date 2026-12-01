import React, { useEffect, useState } from 'react';
import {
  FileSpreadsheet,
  FolderOpen,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import {
  PJ_OPTIONS,
  SASARAN_OPTIONS,
  STATUS_CATEGORIES,
  STATUS_META,
  resolveEffectivePj,
} from '../data/instruments';
import {
  AuditItem,
  InstrumentConfig,
  StatusCapaian,
} from '../types';
import { EvidenceFileUploader } from './EvidenceFileUploader';
import { PjSelect } from './PjSelect';

interface EditableTextareaProps {
  value: string;
  placeholder: string;
  ariaLabel: string;
  rows?: number;
  maxLength?: number;
  disabled?: boolean;
  onCommit: (nextValue: string) => void;
}

const EditableTextarea: React.FC<EditableTextareaProps> = ({
  value,
  placeholder,
  ariaLabel,
  rows = 4,
  maxLength = 4000,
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
      aria-label={ariaLabel}
      value={draft}
      disabled={disabled}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={() => {
        if (!disabled && draft !== value) {
          onCommit(draft);
        }
      }}
      placeholder={placeholder}
      className="w-full rounded-xl border border-slate-300 bg-white p-2.5 text-xs text-slate-800 leading-relaxed focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
    />
  );
};

interface AuditWorksheetProps {
  config: InstrumentConfig;
  items: AuditItem[];
  filteredItems: AuditItem[];
  hasActiveCycle: boolean;
  groupFilter: string;
  sasaranFilter: string;
  statusFilter: string;
  pjFilter: string;
  searchQuery: string;
  onChangeGroupFilter: (groupId: string) => void;
  onChangeSasaranFilter: (sasaran: string) => void;
  onChangeStatusFilter: (status: string) => void;
  onChangePjFilter: (pj: string) => void;
  onChangeSearchQuery: (query: string) => void;
  onResetFilters: () => void;
  onOpenAddModal: (mode?: 'manual' | 'excel') => void;
  onUpdateItemField: (
    itemId: string,
    field: 'realisasi' | 'evidenceLink' | 'catatanRtl' | 'status' | 'pic',
    value: string
  ) => void;
  onDeleteCustomItem: (item: AuditItem) => void;
}

export const AuditWorksheet: React.FC<AuditWorksheetProps> = ({
  config,
  items,
  filteredItems,
  hasActiveCycle,
  groupFilter,
  sasaranFilter,
  statusFilter,
  pjFilter,
  searchQuery,
  onChangeGroupFilter,
  onChangeSasaranFilter,
  onChangeStatusFilter,
  onChangePjFilter,
  onChangeSearchQuery,
  onResetFilters,
  onOpenAddModal,
  onUpdateItemField,
  onDeleteCustomItem,
}) => {
  const activeGroup = config.groups.find((g) => g.id === groupFilter);

  return (
    <div className="space-y-5">
      {/* Filter & Group Selector Panel */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 space-y-4 no-print">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">
              Bank Data Instrumen &amp; Lembar Kerja Audit — {config.shortLabel}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Menampilkan seluruh {items.length} butir standar dan tuntutan mutu {config.unitName}. Lengkapi realisasi, upload berkas eviden, status capaian, PJ unit, serta pengendalian problematika / RTL.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              Reset Filter
            </button>
            <button
              type="button"
              onClick={() => onOpenAddModal('excel')}
              title="Impor banyak indikator sekaligus menggunakan file Excel (.xlsx/.xls/.csv)"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              Impor Excel
            </button>
            <button
              type="button"
              onClick={() => onOpenAddModal('manual')}
              title="Tambah indikator secara manual ke bank data instrumen"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Tambah Manual
            </button>
          </div>
        </div>

        {/* Interactive Group Quick Selector */}
        <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
          <button
            type="button"
            onClick={() => onChangeGroupFilter('ALL')}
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
            const isActive = groupFilter === grp.id;
            return (
              <button
                key={grp.id}
                type="button"
                onClick={() => onChangeGroupFilter(grp.id)}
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

        {/* Search, Sasaran, Status & PJ Filters */}
        <div
          className={`grid grid-cols-1 sm:grid-cols-2 ${
            config.hasSasaranFilter ? 'lg:grid-cols-5' : 'lg:grid-cols-4'
          } gap-3 pt-1`}
        >
          <div className="lg:col-span-2">
            <label
              htmlFor="worksheet-search"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Pencarian Teks Bebas
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                id="worksheet-search"
                type="text"
                value={searchQuery}
                onChange={(e) => onChangeSearchQuery(e.target.value)}
                placeholder="Cari kode, indikator, aspek, PJ, realisasi..."
                className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700"
              />
            </div>
          </div>

          {config.hasSasaranFilter && (
            <div>
              <label
                htmlFor="worksheet-sasaran"
                className="block text-[11px] font-semibold text-slate-600 mb-1"
              >
                Sasaran Mutu
              </label>
              <select
                id="worksheet-sasaran"
                value={sasaranFilter}
                onChange={(e) => onChangeSasaranFilter(e.target.value)}
                className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700 font-medium text-slate-700"
              >
                <option value="ALL">Semua Sasaran Mutu</option>
                {SASARAN_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label
              htmlFor="worksheet-status"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Kesimpulan Status
            </label>
            <select
              id="worksheet-status"
              value={statusFilter}
              onChange={(e) => onChangeStatusFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700 font-medium text-slate-700"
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
              htmlFor="worksheet-pj"
              className="block text-[11px] font-semibold text-slate-600 mb-1"
            >
              Penanggung Jawab (PJ)
            </label>
            <select
              id="worksheet-pj"
              value={pjFilter}
              onChange={(e) => onChangePjFilter(e.target.value)}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-300 bg-white focus:outline-none focus:border-brand-700 font-medium text-slate-700"
            >
              <option value="ALL">Semua PJ Unit</option>
              {PJ_OPTIONS.map((pj) => (
                <option key={pj} value={pj}>
                  {pj}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Active Group Banner */}
      <div className="bg-brand-50 border border-brand-200 rounded-2xl px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-brand-800">
            {activeGroup
              ? `${activeGroup.code} · ${config.shortLabel}`
              : `Semua ${config.groupLabelPlural} · ${config.shortLabel}`}
          </span>
          <h3 className="text-sm font-bold text-brand-950 mt-0.5">
            {activeGroup ? activeGroup.name : config.title}
          </h3>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-brand-900 font-mono tabular-nums shrink-0">
          <span>
            Menampilkan <strong>{filteredItems.length}</strong> dari {items.length} butir Bank Data
          </span>
        </div>
      </div>

      {/* Audit Table */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
        <div className="overflow-x-auto table-container">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-brand-950 text-white uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-3 font-bold w-48">Kode, Unit &amp; PJ</th>
                <th className="py-3.5 px-3 font-bold min-w-[240px]">
                  Aspek Penilaian &amp; {config.id === 'LAMDIK_PBA' ? 'Rujukan DKPS' : 'Sumber Data'}
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[205px]">
                  Target Min &amp; Target Akhir (Unggul)
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[215px]">
                  Realisasi / Hasil Audit
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[210px]">
                  Berkas Eviden (Upload)
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[195px]">
                  Status Capaian
                </th>
                <th className="py-3.5 px-3 font-bold min-w-[235px]">
                  {config.id === 'LAMDIK_PBA' ? (
                    <>
                      Pengendalian Problematika{' '}
                      <span className="arabic-text text-gold-400 font-normal text-xs">
                        (السيطرة على الاشكاليات)
                      </span>{' '}
                      &amp; RTL
                    </>
                  ) : (
                    'Catatan Risiko, Temuan & RTL'
                  )}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-6 text-center text-slate-500">
                    <FolderOpen className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    <p className="text-sm font-bold text-slate-700">
                      {items.length === 0
                        ? 'Belum ada butir standar pada bank data instrumen ini.'
                        : 'Tidak ada aspek penilaian yang cocok dengan filter saat ini.'}
                    </p>
                    {items.length > 0 && (
                      <p className="text-xs text-slate-500 mt-1">
                        Ubah kata kunci pencarian atau klik &quot;Reset Filter&quot;.
                      </p>
                    )}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const statusStyle = item.status
                    ? STATUS_META[item.status as Exclude<StatusCapaian, ''>]
                    : null;

                  return (
                    <tr
                      key={item.id}
                      className="align-top hover:bg-slate-50/75 transition"
                    >
                      {/* Kode & Klaster/Kriteria */}
                      <td className="py-3.5 px-3 space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-bold text-brand-950 text-xs tabular-nums">
                            {item.code}
                          </span>
                          {item.isCustom && (
                            <button
                              type="button"
                              onClick={() => onDeleteCustomItem(item)}
                              title="Hapus sub-indikator custom"
                              className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer no-print"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <div className="text-[11px] font-semibold text-brand-800">
                          {config.itemCodePrefixLabel} {item.indikatorNo}
                        </div>
                        <div className="text-[11px] text-slate-500 leading-snug">
                          {config.id === 'LAMDIK_PBA' ? item.groupName : item.groupId}
                        </div>
                        {config.hasSasaranFilter && item.sasaran !== 'Umum' && (
                          <div className="text-[11px] font-medium text-slate-600">
                            Sasaran: {item.sasaran}
                          </div>
                        )}
                        <div className="pt-1.5">
                          <span className="block text-[10px] font-semibold text-slate-500 mb-1">
                            Penanggung Jawab (PJ)
                          </span>
                          <PjSelect
                            compact
                            disabled={!hasActiveCycle}
                            ariaLabel={`Penanggung Jawab ${item.code}`}
                            value={resolveEffectivePj(item)}
                            onChange={(val) => onUpdateItemField(item.id, 'pic', val)}
                          />
                        </div>
                      </td>

                      {/* Aspek & Sumber Data */}
                      <td className="py-3.5 px-3 space-y-1.5">
                        {config.id !== 'LAMDIK_PBA' && (
                          <p className="text-xs font-bold text-slate-800 leading-snug">
                            {item.indikatorJudul}
                          </p>
                        )}
                        <p className="text-xs text-slate-900 leading-relaxed font-medium">
                          {item.aspek}
                        </p>
                        <div className="bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200/80 text-[11px] text-slate-600">
                          <span className="font-semibold text-slate-700">
                            {config.id === 'LAMDIK_PBA' ? 'Rujukan DKPS & Eviden:' : 'Sumber Data:'}
                          </span>{' '}
                          {item.sumberData}
                        </div>
                      </td>

                      {/* Target Min & Target Akhir (Unggul) */}
                      <td className="py-3.5 px-3 text-[11px] leading-relaxed space-y-2 bg-slate-50/60">
                        <div className="rounded-lg bg-amber-50/70 border border-amber-200/70 px-2.5 py-1.5 text-slate-700">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-amber-800">
                            Minimal Terakreditasi
                          </span>
                          {item.targetTerakreditasi}
                        </div>
                        <div className="rounded-lg bg-emerald-50/70 border border-emerald-200/80 px-2.5 py-1.5 text-brand-950 font-medium">
                          <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-800">
                            Target Akhir (Unggul)
                          </span>
                          {item.targetUnggul}
                        </div>
                      </td>

                      {/* Realisasi */}
                      <td className="py-3.5 px-3">
                        <EditableTextarea
                          disabled={!hasActiveCycle}
                          ariaLabel={`Realisasi ${item.code}`}
                          value={item.realisasi}
                          placeholder="Isi capaian / hasil pemeriksaan lapangan..."
                          onCommit={(val) =>
                            onUpdateItemField(item.id, 'realisasi', val)
                          }
                        />
                      </td>

                      {/* Berkas Eviden */}
                      <td className="py-3.5 px-3">
                        <EvidenceFileUploader
                          disabled={!hasActiveCycle}
                          ariaLabel={`Upload Berkas Eviden ${item.code}`}
                          instrumentId={config.id}
                          cycleId={item.cycleId || 'BANK_DATA'}
                          itemCode={item.code}
                          value={item.evidenceLink}
                          onCommit={(val) =>
                            onUpdateItemField(item.id, 'evidenceLink', val)
                          }
                        />
                      </td>

                      {/* Status Capaian */}
                      <td className="py-3.5 px-3 space-y-2">
                        <select
                          aria-label={`Status Capaian ${item.code}`}
                          value={item.status}
                          disabled={!hasActiveCycle}
                          onChange={(e) =>
                            onUpdateItemField(item.id, 'status', e.target.value)
                          }
                          className={`w-full rounded-xl border px-2.5 py-2 text-xs cursor-pointer focus:outline-none focus:ring-2 focus:ring-brand-600/20 disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed ${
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
                        <p className="text-[10px] text-slate-500 leading-snug">
                          {statusStyle
                            ? statusStyle.description
                            : 'Pilih kesimpulan audit'}
                        </p>
                      </td>

                      {/* Catatan Risiko / Pengendalian Problematika & RTL */}
                      <td className="py-3.5 px-3">
                        <EditableTextarea
                          disabled={!hasActiveCycle}
                          ariaLabel={`Catatan dan RTL ${item.code}`}
                          value={item.catatanRtl}
                          placeholder="Akar masalah, risiko, & Rencana Tindak Lanjut..."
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
      </div>
    </div>
  );
};
