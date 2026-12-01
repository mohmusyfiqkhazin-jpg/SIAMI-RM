import React, { useState } from 'react';
import {
  Building2,
  CheckCircle2,
  Clock,
  MailPlus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { PJ_OPTIONS, PjUnit } from '../data/instruments';
import { BOOTSTRAP_ADMIN_EMAIL, isOfficialDivision } from '../lib/accessControl';
import { UnitAssignment, UserProfile, UserRole } from '../types';

interface AccessManagementModalProps {
  isOpen: boolean;
  users: UserProfile[];
  assignments: UnitAssignment[];
  nonStandardPjCount: number;
  isBusy: boolean;
  onClose: () => void;
  onUpdateUserAccess: (
    targetUser: UserProfile,
    nextRole: UserRole,
    nextUnitId: string
  ) => Promise<void>;
  onSaveEmailAssignment: (payload: {
    email: string;
    displayName: string;
    assignedUnit: PjUnit;
    isActive: boolean;
  }) => Promise<void>;
  onToggleAssignmentActive: (assignment: UnitAssignment) => Promise<void>;
  onDeleteAssignment: (assignment: UnitAssignment) => Promise<void>;
  onNormalizeAllPj: () => Promise<void>;
}

export const AccessManagementModal: React.FC<AccessManagementModalProps> = ({
  isOpen,
  users,
  assignments,
  nonStandardPjCount,
  isBusy,
  onClose,
  onUpdateUserAccess,
  onSaveEmailAssignment,
  onToggleAssignmentActive,
  onDeleteAssignment,
  onNormalizeAllPj,
}) => {
  const [activeTab, setActiveTab] = useState<'users' | 'invites'>('users');
  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [unitInput, setUnitInput] = useState<PjUnit>('Bagian Akademik');
  const [draftEdits, setDraftEdits] = useState<
    Record<string, { role: UserRole; unitId: string }>
  >({});

  if (!isOpen) return null;

  const sortedUsers = [...users].sort((a, b) => {
    const aPending = a.role !== 'ADMIN' && !isOfficialDivision(a.unitId);
    const bPending = b.role !== 'ADMIN' && !isOfficialDivision(b.unitId);
    if (aPending !== bPending) return aPending ? -1 : 1;
    if (a.role === 'ADMIN' && b.role !== 'ADMIN') return -1;
    if (b.role === 'ADMIN' && a.role !== 'ADMIN') return 1;
    return a.name.localeCompare(b.name);
  });

  const pendingCount = users.filter(
    (u) => u.role !== 'ADMIN' && !isOfficialDivision(u.unitId)
  ).length;

  const handleInviteSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedEmail = emailInput.trim().toLowerCase();
    if (!cleanedEmail || !cleanedEmail.includes('@')) return;
    const cleanedName = nameInput.trim() || cleanedEmail.split('@')[0];
    await onSaveEmailAssignment({
      email: cleanedEmail,
      displayName: cleanedName,
      assignedUnit: unitInput,
      isActive: true,
    });
    setEmailInput('');
    setNameInput('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="access-mgmt-title"
    >
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-brand-950 text-white flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-gold-400">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 id="access-mgmt-title" className="text-base font-bold font-display">
                Manajemen Akses Operator LPM &amp; Bagian / Divisi
              </h3>
              <p className="text-[11px] text-emerald-200/85">
                Atur akun Operator LPM dan tetapkan bagian resmi agar setiap divisi hanya mengakses datanya sendiri.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup"
            className="p-1.5 rounded-lg text-emerald-100 hover:bg-white/10 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* PJ Sync Alert if needed */}
        {nonStandardPjCount > 0 && (
          <div className="px-6 py-2.5 bg-amber-50 border-b border-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-950 shrink-0">
            <div>
              Ditemukan <strong>{nonStandardPjCount}</strong> item audit/risiko dengan label PJ lama. Sinkronkan ke 8 Bagian resmi agar akun divisi bisa membacanya secara lengkap.
            </div>
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void onNormalizeAllPj()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-semibold transition cursor-pointer disabled:opacity-50 shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Sinkronkan PJ Standar
            </button>
          </div>
        )}

        {/* Sub-Tabs */}
        <div className="px-6 pt-3 border-b border-slate-200 flex flex-wrap items-center gap-2 bg-slate-50/70 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('users')}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'users'
                ? 'border-brand-900 text-brand-950 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Akun Terdaftar ({users.length})
            {pendingCount > 0 && (
              <span className="px-1.5 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[10px] font-mono">
                {pendingCount} menunggu
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('invites')}
            className={`px-3.5 py-2 rounded-t-xl text-xs font-bold border-b-2 transition cursor-pointer inline-flex items-center gap-1.5 ${
              activeTab === 'invites'
                ? 'border-brand-900 text-brand-950 bg-white'
                : 'border-transparent text-slate-600 hover:text-slate-900'
            }`}
          >
            <MailPlus className="w-3.5 h-3.5" />
            Daftarkan Email Bagian ({assignments.length})
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {activeTab === 'users' ? (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 text-xs text-slate-700 leading-relaxed">
                <strong>Panduan Peran:</strong> <strong>Operator LPM (ADMIN)</strong> memiliki akses penuh mengelola bank data instrumen, siklus, pengesahan RTM, dan seluruh divisi. <strong>PJ Bagian (AUDITEE)</strong> hanya dapat melihat dan mengisi realisasi, upload berkas eviden, serta progres RTL/Risiko pada bagiannya sendiri.
              </div>

              {sortedUsers.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-500">
                  Belum ada akun pengguna yang tercatat.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {sortedUsers.map((u) => {
                    const isBootstrap =
                      u.email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
                    const draft = draftEdits[u.uid] || {
                      role: u.role === 'ADMIN' ? 'ADMIN' : 'AUDITEE',
                      unitId: u.unitId || 'PENDING',
                    };
                    const isPending =
                      draft.role !== 'ADMIN' && !isOfficialDivision(draft.unitId);
                    const hasChanges =
                      draft.role !== (u.role === 'ADMIN' ? 'ADMIN' : 'AUDITEE') ||
                      draft.unitId !== (u.unitId || 'PENDING');

                    return (
                      <div
                        key={u.uid}
                        className={`rounded-xl border p-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 ${
                          u.role !== 'ADMIN' && !isOfficialDivision(u.unitId)
                            ? 'border-amber-300 bg-amber-50/40'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {u.name}
                            </span>
                            {u.role === 'ADMIN' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-brand-900 text-gold-400 text-[10px] font-bold">
                                <ShieldCheck className="w-3 h-3" />
                                Operator LPM
                              </span>
                            ) : isOfficialDivision(u.unitId) ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-900 border border-emerald-200 text-[10px] font-bold">
                                <Building2 className="w-3 h-3" />
                                {u.unitId}
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 border border-amber-300 text-[10px] font-bold">
                                <Clock className="w-3 h-3" />
                                Menunggu Penetapan Bagian
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-600 truncate">
                            {u.email}
                          </div>
                        </div>

                        {isBootstrap ? (
                          <div className="text-[11px] font-semibold text-brand-800 bg-brand-50 border border-brand-200 px-3 py-1.5 rounded-lg shrink-0">
                            Admin Utama LPM (Terkunci)
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            <select
                              aria-label={`Peran ${u.email}`}
                              value={draft.role}
                              onChange={(e) => {
                                const nextRole = e.target.value as UserRole;
                                setDraftEdits((prev) => ({
                                  ...prev,
                                  [u.uid]: {
                                    role: nextRole,
                                    unitId:
                                      nextRole === 'ADMIN'
                                        ? 'LPM'
                                        : isOfficialDivision(draft.unitId)
                                          ? draft.unitId
                                          : 'Bagian Akademik',
                                  },
                                }));
                              }}
                              className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800"
                            >
                              <option value="AUDITEE">PJ Bagian / Divisi</option>
                              <option value="ADMIN">Operator LPM (Penuh)</option>
                            </select>

                            {draft.role !== 'ADMIN' && (
                              <select
                                aria-label={`Bagian ${u.email}`}
                                value={isPending ? 'PENDING' : draft.unitId}
                                onChange={(e) => {
                                  const nextUnit = e.target.value;
                                  setDraftEdits((prev) => ({
                                    ...prev,
                                    [u.uid]: {
                                      role: 'AUDITEE',
                                      unitId: nextUnit,
                                    },
                                  }));
                                }}
                                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-800 min-w-[200px]"
                              >
                                <option value="PENDING">-- Tangguhkan / Belum Ditentukan --</option>
                                {PJ_OPTIONS.map((pj) => (
                                  <option key={pj} value={pj}>
                                    {pj}
                                  </option>
                                ))}
                              </select>
                            )}

                            <button
                              type="button"
                              disabled={isBusy || (!hasChanges && !isPending)}
                              onClick={() => {
                                const targetUnit =
                                  draft.role === 'ADMIN' ? 'LPM' : draft.unitId;
                                void onUpdateUserAccess(u, draft.role, targetUnit);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                            >
                              <UserCheck className="w-3.5 h-3.5" />
                              Simpan Akses
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              <form
                onSubmit={(e) => void handleInviteSubmit(e)}
                className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3"
              >
                <div className="text-xs font-bold text-slate-900">
                  Daftarkan Email Google Bagian / Divisi Sebelum Login Pertama
                </div>
                <p className="text-[11px] text-slate-600">
                  Ketika pemilik email Google di bawah ini masuk ke SI-AMI untuk pertama kalinya, sistem otomatis langsung mengarahkan dan membatasi aksesnya hanya ke Bagian/Divisi yang dipilih.
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label
                      htmlFor="invite-email"
                      className="block text-[11px] font-semibold text-slate-700 mb-1"
                    >
                      Email Google Akun Bagian *
                    </label>
                    <input
                      id="invite-email"
                      type="email"
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="contoh: akademik@staiis.ac.id"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-brand-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="invite-name"
                      className="block text-[11px] font-semibold text-slate-700 mb-1"
                    >
                      Nama Pejabat / Pengelola
                    </label>
                    <input
                      id="invite-name"
                      type="text"
                      value={nameInput}
                      onChange={(e) => setNameInput(e.target.value)}
                      placeholder="contoh: Ka. Bag Akademik"
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs focus:border-brand-700 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="invite-unit"
                      className="block text-[11px] font-semibold text-slate-700 mb-1"
                    >
                      Bagian / Divisi Resmi *
                    </label>
                    <select
                      id="invite-unit"
                      value={unitInput}
                      onChange={(e) => setUnitInput(e.target.value as PjUnit)}
                      className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800 focus:border-brand-700 focus:outline-none"
                    >
                      {PJ_OPTIONS.map((pj) => (
                        <option key={pj} value={pj}>
                          {pj}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={isBusy || !emailInput.trim()}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-bold transition cursor-pointer disabled:opacity-50"
                  >
                    <MailPlus className="w-3.5 h-3.5 text-gold-400" />
                    Daftarkan Email Bagian
                  </button>
                </div>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800">
                  Daftar Email Bagian Terdaftar ({assignments.length})
                </div>
                {assignments.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-xs text-slate-500">
                    Belum ada email bagian yang didaftarkan terlebih dahulu.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden bg-white">
                    {assignments.map((asgn) => (
                      <div
                        key={asgn.id}
                        className="p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-900">
                              {asgn.displayName}
                            </span>
                            <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-[10px] font-bold">
                              {asgn.assignedUnit}
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold ${
                                asgn.isActive
                                  ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                  : 'bg-slate-100 text-slate-500 border border-slate-200'
                              }`}
                            >
                              {asgn.isActive ? 'Aktif' : 'Nonaktif'}
                            </span>
                          </div>
                          <div className="text-[11px] font-mono text-slate-600 truncate mt-0.5">
                            {asgn.email}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onToggleAssignmentActive(asgn)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-[11px] font-semibold text-slate-700 transition cursor-pointer"
                          >
                            <CheckCircle2 className="w-3 h-3" />
                            {asgn.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => void onDeleteAssignment(asgn)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-semibold text-rose-700 transition cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            Hapus
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700 transition cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
};
