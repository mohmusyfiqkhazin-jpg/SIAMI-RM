import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  User as FirebaseUser,
  onAuthStateChanged,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowLeftRight,
  Award,
  Building2,
  ClipboardCheck,
  Clock,
  Download,
  FileCheck2,
  FileSpreadsheet,
  Home,
  Languages,
  LogIn,
  LogOut,
  Menu,
  Printer,
  RotateCcw,
  Scale,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  TableProperties,
  TrendingUp,
  Users,
  X,
} from 'lucide-react';
import { AccessManagementModal } from './components/AccessManagementModal';
import { AuditExecutionView } from './components/AuditExecutionView';
import { AuditWorksheet } from './components/AuditWorksheet';
import { ExecutiveSummary } from './components/ExecutiveSummary';
import {
  InstrumentCardSummary,
  InstrumentSelector,
} from './components/InstrumentSelector';
import { CycleSummaryEntry, MetadataAndGuide } from './components/MetadataAndGuide';
import {
  AddIndicatorModal,
  AddRiskModal,
  CustomIndicatorDraft,
  CustomRiskDraft,
  DeleteCycleConfirmModal,
  NewCycleDraft,
  NewCycleModal,
  ResetConfirmModal,
  ToastContainer,
} from './components/Modals';
import { QualityImprovementView } from './components/QualityImprovementView';
import {
  EditableRiskTextField,
  RiskManagementView,
} from './components/RiskManagementView';
import { RtlControlView } from './components/RtlControlView';
import { RtlRtmView } from './components/RtlRtmView';
import { TargetAkhirExportView } from './components/TargetAkhirExportView';
import {
  BANK_DATA_CYCLE_ID,
  DEFAULT_CYCLE_ID,
  INSTRUMENT_CONFIGS,
  INSTRUMENT_ORDER,
  ORG_ID,
  PJ_OPTIONS,
  PjUnit,
  STATUS_CATEGORIES,
  clampAuditItem,
  computeInstrumentStats,
  getDefaultItemsForInstrument,
  getDefaultSessionForInstrument,
  inferPjForAuditItem,
  resolveEffectivePj,
  toCycleItemDocId,
  toCycleSessionDocId,
} from './data/instruments';
import {
  buildDefaultRiskForAuditItem,
  clampRiskItem,
  enrichRiskItemDefaults,
  toCycleRiskDocId,
} from './data/riskManagement';
import {
  BOOTSTRAP_ADMIN_EMAIL,
  emailToAssignmentId,
  getLockedDivision,
  isOfficialDivision,
  isOperatorLpmUser,
} from './lib/accessControl';
import {
  TargetAkhirDatasetEntry,
  exportAtlCsv,
  exportAuditCsv,
  exportInstrumenCsv,
  exportManajemenRisikoCsv,
  exportPeningkatanMutuCsv,
  exportRtmCsv,
  exportSiklusCsv,
  exportTargetAkhirCompleteCsv,
} from './lib/csvExport';
import {
  OperationType,
  auth,
  db,
  googleProvider,
  handleFirestoreError,
} from './lib/firebase';
import {
  AuditItem,
  AuditSession,
  InstrumentId,
  KeputusanRtm,
  PencapaianTargetAkhir,
  RiskItem,
  StatusCapaian,
  StatusMitigasiRisiko,
  StatusRtl,
  ToastMessage,
  UnitAssignment,
  UserProfile,
  UserRole,
  WorkspaceTab,
} from './types';

const CLEARED_INSTRUMENTS_STORAGE_KEY = `siami_cleared_instruments_${ORG_ID}`;

function loadClearedInstruments(): InstrumentId[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CLEARED_INSTRUMENTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (x): x is InstrumentId =>
        x === 'IAPT' || x === 'IAPTS' || x === 'LAMDIK_PBA'
    );
  } catch {
    return [];
  }
}

function saveClearedInstruments(list: InstrumentId[]) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      CLEARED_INSTRUMENTS_STORAGE_KEY,
      JSON.stringify(list)
    );
  } catch {
    // ignore storage quota errors
  }
}

const MENU_META: Record<
  WorkspaceTab,
  { label: string; exportLabel: string }
> = {
  beranda: { label: 'Beranda', exportLabel: '' },
  instrumen: { label: 'Instrumen', exportLabel: 'Ekspor Data Instrumen' },
  siklus: { label: 'Siklus', exportLabel: 'Ekspor Data Siklus' },
  audit: { label: 'Audit', exportLabel: 'Ekspor Data Audit' },
  'manajemen-risiko': {
    label: 'Manajemen Risiko',
    exportLabel: 'Ekspor Data Manajemen Risiko',
  },
  rtm: { label: 'RTM', exportLabel: 'Ekspor Data RTM' },
  'pengendalian-rtl': {
    label: 'Pengendalian RTL (ATL)',
    exportLabel: 'Ekspor Data RTL (ATL)',
  },
  'peningkatan-mutu': {
    label: 'Peningkatan Mutu',
    exportLabel: 'Ekspor Data Peningkatan Mutu',
  },
  'ekspor-target-akhir': {
    label: 'Ekspor Target Akhir',
    exportLabel: 'Ekspor Semua Target Akhir',
  },
};

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [profileReady, setProfileReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [allUsers, setAllUsers] = useState<UserProfile[]>([]);
  const [unitAssignments, setUnitAssignments] = useState<UnitAssignment[]>([]);
  const [isAccessModalOpen, setIsAccessModalOpen] = useState(false);

  const [hasSelectedInstrument, setHasSelectedInstrument] = useState(false);
  const [activeInstrument, setActiveInstrument] = useState<InstrumentId>('IAPT');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('beranda');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [allSessions, setAllSessions] = useState<AuditSession[]>([]);
  const [selectedCycleByInstrument, setSelectedCycleByInstrument] = useState<
    Partial<Record<InstrumentId, string>>
  >({});
  const [itemsList, setItemsList] = useState<AuditItem[]>([]);
  const [riskItemsList, setRiskItemsList] = useState<RiskItem[]>([]);
  const [sessionsLoaded, setSessionsLoaded] = useState(false);
  const [itemsLoaded, setItemsLoaded] = useState(false);
  const [risksLoaded, setRisksLoaded] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [isMutating, setIsMutating] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('');

  // Worksheet Filters
  const [groupFilter, setGroupFilter] = useState<string>('ALL');
  const [pjFilter, setPjFilter] = useState<string>('ALL');
  const [sasaranFilter, setSasaranFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Modals & Toasts
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [addModalMode, setAddModalMode] = useState<'manual' | 'excel'>('manual');
  const [isAddRiskModalOpen, setIsAddRiskModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [isNewCycleModalOpen, setIsNewCycleModalOpen] = useState(false);
  const [clearedInstruments, setClearedInstruments] = useState<InstrumentId[]>(() =>
    loadClearedInstruments()
  );
  const [deleteCycleModalState, setDeleteCycleModalState] = useState<{
    mode: 'SINGLE' | 'ALL';
    entry?: CycleSummaryEntry;
  } | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const seedingRef = useRef(false);
  const riskSeedingRef = useRef(false);
  const syncedRiskSignatureRef = useRef<string>('');

  const addToast = (message: string, tone: ToastMessage['tone'] = 'info') => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { id, message, tone }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  };

  const isOperatorLpm = useMemo(
    () => isOperatorLpmUser(firebaseUser?.email, userProfile),
    [firebaseUser?.email, userProfile]
  );

  const userDivision = useMemo(
    () => getLockedDivision(firebaseUser?.email, userProfile),
    [firebaseUser?.email, userProfile]
  );

  const isPendingDivisionApproval = Boolean(
    authReady &&
      firebaseUser &&
      firebaseUser.emailVerified &&
      profileReady &&
      !isOperatorLpm &&
      !userDivision
  );

  const pendingUsersCount = useMemo(
    () =>
      allUsers.filter((u) => u.role !== 'ADMIN' && !isOfficialDivision(u.unitId))
        .length,
    [allUsers]
  );

  const nonStandardPjCount = useMemo(() => {
    let count = 0;
    for (const it of itemsList) {
      if (!isOfficialDivision(it.pic)) count += 1;
    }
    for (const r of riskItemsList) {
      if (!isOfficialDivision(r.pic)) count += 1;
    }
    return count;
  }, [itemsList, riskItemsList]);

  // 1. Auth Listener & Live User Profile Provisioning (with Pre-Invite Auto-Match)
  useEffect(() => {
    let unsubUserDoc: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, (user) => {
      if (unsubUserDoc) {
        unsubUserDoc();
        unsubUserDoc = null;
      }

      setFirebaseUser(user);
      setAuthReady(true);

      if (!user || !user.emailVerified) {
        setUserProfile(null);
        setProfileReady(!user);
        setAllUsers([]);
        setUnitAssignments([]);
        setAllSessions([]);
        setItemsList([]);
        setRiskItemsList([]);
        setSessionsLoaded(false);
        setItemsLoaded(false);
        setRisksLoaded(false);
        setHasSelectedInstrument(false);
        return;
      }

      setProfileReady(false);
      const userPath = `users/${user.uid}`;
      const userRef = doc(db, 'users', user.uid);
      const normalizedEmail = (user.email || '').trim().toLowerCase();
      const isBootstrapAdmin =
        normalizedEmail === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

      unsubUserDoc = onSnapshot(
        userRef,
        async (snap) => {
          try {
            if (!snap.exists()) {
              if (isBootstrapAdmin) {
                const adminProfile = {
                  name: (user.displayName || 'Operator LPM').slice(0, 120),
                  email: normalizedEmail.slice(0, 160),
                  role: 'ADMIN' as UserRole,
                  unitId: 'LPM',
                };
                await setDoc(userRef, adminProfile);
                setUserProfile({ uid: user.uid, ...adminProfile });
                setProfileReady(true);
                return;
              }

              let matchedUnit: string | null = null;
              let matchedInviteId: string | undefined;
              if (normalizedEmail) {
                try {
                  const candidateId = await emailToAssignmentId(normalizedEmail);
                  const inviteSnap = await getDoc(
                    doc(db, 'unitAssignments', candidateId)
                  );
                  if (inviteSnap.exists()) {
                    const invData = inviteSnap.data();
                    if (
                      invData.isActive === true &&
                      isOfficialDivision(invData.assignedUnit)
                    ) {
                      matchedUnit = String(invData.assignedUnit);
                      matchedInviteId = candidateId;
                    }
                  }
                } catch {
                  // Pre-registration doc may not exist; default to PENDING
                }
              }

              const nextProfile = {
                name: (user.displayName || normalizedEmail || 'Pengguna Bagian').slice(
                  0,
                  120
                ),
                email: (normalizedEmail || 'user@staiis.ac.id').slice(0, 160),
                role: 'AUDITEE' as UserRole,
                unitId: matchedUnit || 'PENDING',
                ...(matchedInviteId ? { inviteId: matchedInviteId } : {}),
              };
              await setDoc(userRef, nextProfile);
              setUserProfile({ uid: user.uid, ...nextProfile });
              setProfileReady(true);
              return;
            }

            const data = snap.data();
            if (isBootstrapAdmin && data.role !== 'ADMIN') {
              await updateDoc(userRef, {
                role: 'ADMIN',
                unitId: 'LPM',
              });
              return;
            }

            setUserProfile({
              uid: user.uid,
              name: String(data.name || user.displayName || 'Pengguna'),
              email: String(data.email || normalizedEmail),
              role: (data.role || 'AUDITEE') as UserRole,
              unitId: data.unitId ? String(data.unitId) : undefined,
              inviteId: data.inviteId ? String(data.inviteId) : undefined,
            });
            setProfileReady(true);
          } catch (error) {
            setProfileReady(true);
            handleFirestoreError(error, OperationType.GET, userPath);
          }
        },
        (error) => {
          setProfileReady(true);
          handleFirestoreError(error, OperationType.GET, userPath);
        }
      );
    });

    return () => {
      if (unsubUserDoc) unsubUserDoc();
      unsubAuth();
    };
  }, []);

  // 2. Real-Time Firestore Listeners (Operator LPM = seluruh STAIIS; Bagian = pic == divisi)
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !profileReady
    ) {
      return;
    }

    if (!isOperatorLpm && !userDivision) {
      setAllSessions([]);
      setItemsList([]);
      setRiskItemsList([]);
      setSessionsLoaded(true);
      setItemsLoaded(true);
      setRisksLoaded(true);
      return;
    }

    setSessionsLoaded(false);
    setItemsLoaded(false);
    setRisksLoaded(false);

    const sessionsQuery = query(
      collection(db, 'auditSessions'),
      where('orgId', '==', ORG_ID)
    );
    const itemsQuery = isOperatorLpm
      ? query(collection(db, 'auditItems'), where('orgId', '==', ORG_ID))
      : query(
          collection(db, 'auditItems'),
          where('orgId', '==', ORG_ID),
          where('pic', '==', userDivision)
        );
    const risksQuery = isOperatorLpm
      ? query(collection(db, 'riskItems'), where('orgId', '==', ORG_ID))
      : query(
          collection(db, 'riskItems'),
          where('orgId', '==', ORG_ID),
          where('pic', '==', userDivision)
        );

    const unsubSessions = onSnapshot(
      sessionsQuery,
      (snapshot) => {
        const next: AuditSession[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          const instId = d.instrumentId as InstrumentId;
          if (instId === 'IAPT' || instId === 'IAPTS' || instId === 'LAMDIK_PBA') {
            next.push({
              id: docSnap.id,
              orgId: 'STAIIS',
              instrumentId: instId,
              cycleId: d.cycleId ? String(d.cycleId) : undefined,
              isActiveCycle:
                typeof d.isActiveCycle === 'boolean' ? d.isActiveCycle : undefined,
              tahunAkademik: String(d.tahunAkademik || ''),
              tanggalAudit: String(d.tanggalAudit || ''),
              ketuaAuditor: String(d.ketuaAuditor || ''),
              anggotaAuditor: String(d.anggotaAuditor || ''),
              kaprodiAuditee: String(d.kaprodiAuditee || ''),
              statusDokumen: d.statusDokumen,
              updatedBy: String(d.updatedBy || ''),
              updatedAt: d.updatedAt,
            });
          }
        });
        setAllSessions(next);
        setSessionsLoaded(true);
        setLastSyncedAt(
          new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'auditSessions');
      }
    );

    const unsubItems = onSnapshot(
      itemsQuery,
      (snapshot) => {
        const nextItems: AuditItem[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          if (!isOperatorLpm && d.cycleId === BANK_DATA_CYCLE_ID) {
            return;
          }
          nextItems.push({
            id: docSnap.id,
            orgId: 'STAIIS',
            instrumentId: d.instrumentId as InstrumentId,
            cycleId: d.cycleId ? String(d.cycleId) : undefined,
            isAudited: typeof d.isAudited === 'boolean' ? d.isAudited : true,
            code: String(d.code || ''),
            groupId: String(d.groupId || ''),
            groupName: String(d.groupName || ''),
            indikatorNo: Number(d.indikatorNo || 0),
            indikatorJudul: String(d.indikatorJudul || ''),
            aspek: String(d.aspek || ''),
            sumberData: String(d.sumberData || ''),
            sasaran: d.sasaran || 'Umum',
            targetTerakreditasi: String(d.targetTerakreditasi || ''),
            targetUnggul: String(d.targetUnggul || ''),
            targetSiklus: String(d.targetSiklus || ''),
            persentaseTargetAkhir:
              typeof d.persentaseTargetAkhir === 'number' &&
              !Number.isNaN(d.persentaseTargetAkhir)
                ? d.persentaseTargetAkhir
                : undefined,
            pencapaianTargetAkhir: (d.pencapaianTargetAkhir || '') as PencapaianTargetAkhir,
            keputusanRtm: (d.keputusanRtm || '') as KeputusanRtm,
            status: (d.status || '') as StatusCapaian,
            realisasi: String(d.realisasi || ''),
            evidenceLink: String(d.evidenceLink || ''),
            catatanRtl: String(d.catatanRtl || ''),
            pic: String(d.pic || ''),
            targetWaktu: String(d.targetWaktu || ''),
            statusRtl: (d.statusRtl || 'Belum Mulai') as StatusRtl,
            isCustom: Boolean(d.isCustom),
            sortOrder: Number(d.sortOrder || 0),
            updatedBy: String(d.updatedBy || ''),
            updatedAt: d.updatedAt,
          });
        });
        nextItems.sort((a, b) => a.sortOrder - b.sortOrder);
        setItemsList(nextItems);
        setItemsLoaded(true);
        setLastSyncedAt(
          new Date().toLocaleTimeString('id-ID', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          })
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'auditItems');
      }
    );

    const unsubRisks = onSnapshot(
      risksQuery,
      (snapshot) => {
        const nextRisks: RiskItem[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          nextRisks.push(
            enrichRiskItemDefaults({
              id: docSnap.id,
              orgId: 'STAIIS',
              instrumentId: d.instrumentId as InstrumentId,
              cycleId: String(d.cycleId || DEFAULT_CYCLE_ID),
              kodeRisiko: String(d.kodeRisiko || ''),
              indikatorTerkait: String(d.indikatorTerkait || ''),
              kategoriRisiko: d.kategoriRisiko
                ? String(d.kategoriRisiko)
                : undefined,
              sptTerdampak: d.sptTerdampak ? String(d.sptTerdampak) : undefined,
              unitKerja: String(d.unitKerja || ''),
              riskOwner: String(d.riskOwner || ''),
              pernyataanRisiko: String(d.pernyataanRisiko || ''),
              penyebabRisiko: String(d.penyebabRisiko || ''),
              dampakRisiko: String(d.dampakRisiko || ''),
              pengendalianEksisting: d.pengendalianEksisting
                ? String(d.pengendalianEksisting)
                : undefined,
              kemungkinan: Number(d.kemungkinan || 1),
              dampak: Number(d.dampak || 1),
              rencanaMitigasi: String(d.rencanaMitigasi || ''),
              kemungkinanResidual: Number(d.kemungkinanResidual || 1),
              dampakResidual: Number(d.dampakResidual || 1),
              pic: String(d.pic || ''),
              targetWaktu: String(d.targetWaktu || ''),
              statusMitigasi: (d.statusMitigasi || 'Belum Dimitigasi') as StatusMitigasiRisiko,
              isCustom: Boolean(d.isCustom),
              sortOrder: Number(d.sortOrder || 0),
              updatedBy: String(d.updatedBy || ''),
              updatedAt: d.updatedAt,
            })
          );
        });
        nextRisks.sort((a, b) => a.sortOrder - b.sortOrder);
        setRiskItemsList(nextRisks);
        setRisksLoaded(true);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'riskItems');
      }
    );

    return () => {
      unsubSessions();
      unsubItems();
      unsubRisks();
    };
  }, [authReady, firebaseUser, profileReady, isOperatorLpm, userDivision]);

  // 2b. Operator LPM Listeners (Daftar Pengguna & Undangan Bagian)
  useEffect(() => {
    if (
      !authReady ||
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !profileReady ||
      !isOperatorLpm
    ) {
      return;
    }

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        const list: UserProfile[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            uid: docSnap.id,
            name: String(d.name || ''),
            email: String(d.email || ''),
            role: (d.role || 'AUDITEE') as UserRole,
            unitId: d.unitId ? String(d.unitId) : undefined,
            inviteId: d.inviteId ? String(d.inviteId) : undefined,
          });
        });
        setAllUsers(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'users');
      }
    );

    const unsubAssignments = onSnapshot(
      collection(db, 'unitAssignments'),
      (snapshot) => {
        const list: UnitAssignment[] = [];
        snapshot.forEach((docSnap) => {
          const d = docSnap.data();
          list.push({
            id: docSnap.id,
            email: String(d.email || ''),
            displayName: String(d.displayName || ''),
            assignedUnit: String(d.assignedUnit || 'Bagian Akademik') as PjUnit,
            role: (d.role || 'AUDITEE') as 'ADMIN' | 'AUDITEE',
            isActive: Boolean(d.isActive),
            updatedBy: String(d.updatedBy || ''),
            updatedAt: d.updatedAt,
          });
        });
        list.sort((a, b) => a.email.localeCompare(b.email));
        setUnitAssignments(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'unitAssignments');
      }
    );

    return () => {
      unsubUsers();
      unsubAssignments();
    };
  }, [authReady, firebaseUser, profileReady, isOperatorLpm]);

  // Redirect division user if activeTab points to Admin-only menu
  useEffect(() => {
    if (
      profileReady &&
      !isOperatorLpm &&
      (activeTab === 'instrumen' || activeTab === 'siklus')
    ) {
      setActiveTab('audit');
    }
  }, [profileReady, isOperatorLpm, activeTab]);

  // 3. Automatic Idempotent Seeding for Missing Instruments (Operator LPM Only)
  useEffect(() => {
    if (
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !profileReady ||
      !isOperatorLpm ||
      !sessionsLoaded ||
      !itemsLoaded ||
      seedingRef.current
    ) {
      return;
    }

    const missingInstruments = INSTRUMENT_ORDER.filter((instId) => {
      if (clearedInstruments.includes(instId)) return false;
      const hasSession = allSessions.some((s) => s.instrumentId === instId);
      const hasItems = itemsList.some(
        (item) =>
          item.instrumentId === instId && item.cycleId !== BANK_DATA_CYCLE_ID
      );
      return !hasSession || !hasItems;
    });

    if (missingInstruments.length === 0) return;

    seedingRef.current = true;
    setIsSeeding(true);

    const runSeed = async () => {
      try {
        const batch = writeBatch(db);
        let opsCount = 0;

        for (const instId of missingInstruments) {
          const hasSession = allSessions.some((s) => s.instrumentId === instId);
          if (!hasSession) {
            const defaultSession = getDefaultSessionForInstrument(
              instId,
              firebaseUser.uid
            );
            const { id: sessionDocId, ...sessionFields } = defaultSession;
            batch.set(doc(db, 'auditSessions', sessionDocId), {
              ...sessionFields,
              updatedAt: serverTimestamp(),
            });
            opsCount += 1;
          }

          const existingForInst = itemsList.some(
            (item) => item.instrumentId === instId
          );
          if (!existingForInst) {
            const defaultItems = getDefaultItemsForInstrument(
              instId,
              firebaseUser.uid
            );
            for (const item of defaultItems) {
              const { id: itemDocId, ...itemFields } = item;
              batch.set(doc(db, 'auditItems', itemDocId), {
                ...itemFields,
                updatedAt: serverTimestamp(),
              });
              opsCount += 1;
            }
          }
        }

        if (opsCount > 0) {
          await batch.commit();
          addToast(
            'Database AMI 3 instrumen berhasil disiapkan di Firestore.',
            'success'
          );
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'auditItems/seed');
      } finally {
        setIsSeeding(false);
        seedingRef.current = false;
      }
    };

    void runSeed();
  }, [
    firebaseUser,
    profileReady,
    isOperatorLpm,
    sessionsLoaded,
    itemsLoaded,
    allSessions,
    itemsList,
    clearedInstruments,
  ]);

  // 3b. Automatic Idempotent Sync for Risk Management matching Cycle-Selected Indicators (Operator LPM Only)
  useEffect(() => {
    if (
      !firebaseUser ||
      !firebaseUser.emailVerified ||
      !profileReady ||
      !isOperatorLpm ||
      !sessionsLoaded ||
      !itemsLoaded ||
      !risksLoaded ||
      seedingRef.current ||
      riskSeedingRef.current
    ) {
      return;
    }

    const existingDocIds = new Set(riskItemsList.map((r) => r.id));
    const missingRisks: Array<Omit<RiskItem, 'updatedAt'>> = [];

    for (const instId of INSTRUMENT_ORDER) {
      const instSessions = allSessions
        .filter((s) => s.instrumentId === instId)
        .sort((a, b) => {
          const aIsDef = (a.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID;
          const bIsDef = (b.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID;
          if (aIsDef !== bIsDef) return aIsDef ? -1 : 1;
          return a.tanggalAudit.localeCompare(b.tanggalAudit);
        });
      if (instSessions.length === 0) continue;

      const chosen = selectedCycleByInstrument[instId];
      const activeSess =
        (chosen &&
          instSessions.find(
            (s) => (s.cycleId || DEFAULT_CYCLE_ID) === chosen
          )) ||
        instSessions.find((s) => s.isActiveCycle === true) ||
        instSessions.find(
          (s) => (s.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID
        ) ||
        instSessions[0];
      const cId = activeSess.cycleId || DEFAULT_CYCLE_ID;

      const scoped = itemsList
        .filter(
          (it) =>
            it.instrumentId === instId &&
            (it.cycleId || DEFAULT_CYCLE_ID) === cId &&
            it.isAudited !== false
        )
        .sort((a, b) => a.sortOrder - b.sortOrder);

      const cycleRisks = riskItemsList.filter(
        (r) =>
          r.instrumentId === instId &&
          (r.cycleId || DEFAULT_CYCLE_ID) === cId
      );
      const coveredIndicators = new Set(
        cycleRisks.map((r) => r.indikatorTerkait).filter(Boolean)
      );

      for (const item of scoped) {
        if (coveredIndicators.has(item.code)) continue;
        const candidate = buildDefaultRiskForAuditItem(
          item,
          firebaseUser.uid,
          cId,
          item.sortOrder
        );
        if (!existingDocIds.has(candidate.id)) {
          missingRisks.push(candidate);
          existingDocIds.add(candidate.id);
          coveredIndicators.add(item.code);
        }
      }
    }

    if (missingRisks.length === 0) return;

    const signature = missingRisks
      .map((r) => r.id)
      .sort()
      .join('|');
    if (syncedRiskSignatureRef.current === signature) return;
    syncedRiskSignatureRef.current = signature;

    riskSeedingRef.current = true;
    const syncCycleRisks = async () => {
      try {
        const chunkSize = 400;
        for (let i = 0; i < missingRisks.length; i += chunkSize) {
          const slice = missingRisks.slice(i, i + chunkSize);
          const batch = writeBatch(db);
          for (const risk of slice) {
            const { id: riskDocId, ...fields } = risk;
            batch.set(doc(db, 'riskItems', riskDocId), {
              ...fields,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'riskItems/seed');
      } finally {
        riskSeedingRef.current = false;
      }
    };

    void syncCycleRisks();
  }, [
    firebaseUser,
    profileReady,
    isOperatorLpm,
    sessionsLoaded,
    itemsLoaded,
    risksLoaded,
    allSessions,
    itemsList,
    riskItemsList,
    selectedCycleByInstrument,
  ]);

  // Derived active summaries across all 3 instruments (for InstrumentSelector & TargetAkhirExportView)
  const allInstrumentDatasets: TargetAkhirDatasetEntry[] = useMemo(() => {
    return INSTRUMENT_ORDER.map((instId) => {
      const cfg = INSTRUMENT_CONFIGS[instId];
      const instSessions = allSessions
        .filter((s) => s.instrumentId === instId)
        .sort((a, b) => {
          const aIsDef = (a.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID;
          const bIsDef = (b.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID;
          if (aIsDef !== bIsDef) return aIsDef ? -1 : 1;
          return a.tanggalAudit.localeCompare(b.tanggalAudit);
        });
      const chosen = selectedCycleByInstrument[instId];
      const activeSess =
        instSessions.length === 0
          ? {
              ...getDefaultSessionForInstrument(
                instId,
                firebaseUser?.uid || 'system',
                DEFAULT_CYCLE_ID
              ),
              cycleId: '',
              tahunAkademik: 'Belum ada siklus',
              statusDokumen: 'Draft Desk Evaluation' as const,
            }
          : (chosen &&
              instSessions.find(
                (s) => (s.cycleId || DEFAULT_CYCLE_ID) === chosen
              )) ||
            instSessions.find((s) => s.isActiveCycle === true) ||
            instSessions.find(
              (s) => (s.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID
            ) ||
            instSessions[0];
      const cId = instSessions.length === 0 ? '' : activeSess.cycleId || DEFAULT_CYCLE_ID;
      const scoped = cId
        ? itemsList
            .filter(
              (it) =>
                it.instrumentId === instId &&
                (it.cycleId || DEFAULT_CYCLE_ID) === cId &&
                it.isAudited !== false
            )
            .sort((a, b) => a.sortOrder - b.sortOrder)
        : [];

      const scopedOrder = new Map<string, number>();
      scoped.forEach((it, idx) => scopedOrder.set(it.code, idx));

      const instRisks = cId
        ? riskItemsList
            .filter((r) => {
              if (
                r.instrumentId !== instId ||
                (r.cycleId || DEFAULT_CYCLE_ID) !== cId
              ) {
                return false;
              }
              if (r.indikatorTerkait) {
                return scopedOrder.has(r.indikatorTerkait);
              }
              return Boolean(r.isCustom);
            })
            .sort((a, b) => {
              const aOrd = a.indikatorTerkait
                ? (scopedOrder.get(a.indikatorTerkait) ?? 9999)
                : 9999 + a.sortOrder;
              const bOrd = b.indikatorTerkait
                ? (scopedOrder.get(b.indikatorTerkait) ?? 9999)
                : 9999 + b.sortOrder;
              if (aOrd !== bOrd) return aOrd - bOrd;
              return a.sortOrder - b.sortOrder;
            })
        : [];

      return {
        config: cfg,
        session: activeSess,
        items: scoped,
        riskItems: instRisks,
      };
    });
  }, [allSessions, itemsList, riskItemsList, selectedCycleByInstrument, firebaseUser?.uid]);

  const instrumentCardSummaries: InstrumentCardSummary[] = useMemo(() => {
    return allInstrumentDatasets.map((entry) => {
      const hasSession = allSessions.some((s) => s.instrumentId === entry.config.id);
      const cId = hasSession ? entry.session.cycleId || DEFAULT_CYCLE_ID : '';
      const totalItemsCount = cId
        ? itemsList.filter(
            (it) =>
              it.instrumentId === entry.config.id &&
              (it.cycleId || DEFAULT_CYCLE_ID) === cId
          ).length
        : 0;
      return {
        instrumentId: entry.config.id,
        session: entry.session,
        totalItemsCount,
        scopedItems: entry.items,
        riskItems: entry.riskItems,
      };
    });
  }, [allInstrumentDatasets, itemsList, allSessions]);

  // Derived active data for activeInstrument
  const activeConfig = INSTRUMENT_CONFIGS[activeInstrument];

  const sessionsForInstrument = useMemo(() => {
    return allSessions
      .filter((s) => s.instrumentId === activeInstrument)
      .sort((a, b) => {
        const aIsDef = (a.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID;
        const bIsDef = (b.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID;
        if (aIsDef !== bIsDef) return aIsDef ? -1 : 1;
        return a.tanggalAudit.localeCompare(b.tanggalAudit);
      });
  }, [allSessions, activeInstrument]);

  const activeCycleId = useMemo(() => {
    if (sessionsForInstrument.length === 0) return '';
    const chosen = selectedCycleByInstrument[activeInstrument];
    if (
      chosen &&
      sessionsForInstrument.some(
        (s) => (s.cycleId || DEFAULT_CYCLE_ID) === chosen
      )
    ) {
      return chosen;
    }
    const flagged = sessionsForInstrument.find((s) => s.isActiveCycle === true);
    if (flagged) return flagged.cycleId || DEFAULT_CYCLE_ID;
    const defSess = sessionsForInstrument.find(
      (s) => (s.cycleId || DEFAULT_CYCLE_ID) === DEFAULT_CYCLE_ID
    );
    if (defSess) return DEFAULT_CYCLE_ID;
    return sessionsForInstrument[0]?.cycleId || DEFAULT_CYCLE_ID;
  }, [selectedCycleByInstrument, activeInstrument, sessionsForInstrument]);

  const activeSession: AuditSession = useMemo(() => {
    const found = sessionsForInstrument.find(
      (s) => (s.cycleId || DEFAULT_CYCLE_ID) === activeCycleId
    );
    if (found) return found;
    const fallback = getDefaultSessionForInstrument(
      activeInstrument,
      firebaseUser?.uid || 'system',
      DEFAULT_CYCLE_ID
    );
    if (sessionsForInstrument.length === 0) {
      return {
        ...fallback,
        cycleId: '',
        tahunAkademik: 'Belum ada siklus',
        tanggalAudit: new Date().toISOString().slice(0, 10),
        statusDokumen: 'Draft Desk Evaluation',
      };
    }
    return fallback;
  }, [sessionsForInstrument, activeCycleId, activeInstrument, firebaseUser?.uid]);

  const activeCycleItems = useMemo(() => {
    if (!activeCycleId) return [];
    return itemsList
      .filter(
        (item) =>
          item.instrumentId === activeInstrument &&
          (item.cycleId || DEFAULT_CYCLE_ID) === activeCycleId
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);
  }, [itemsList, activeInstrument, activeCycleId]);

  const scopedItems = useMemo(() => {
    return activeCycleItems.filter((item) => item.isAudited !== false);
  }, [activeCycleItems]);

  // Bank Data Instrumen: selalu tampilkan seluruh butir instrumen (termasuk tambahan manual / impor Excel)
  const instrumentBankItems = useMemo(() => {
    const bankCustomItems = itemsList
      .filter(
        (it) =>
          it.instrumentId === activeInstrument &&
          it.cycleId === BANK_DATA_CYCLE_ID &&
          it.isCustom
      )
      .sort((a, b) => a.sortOrder - b.sortOrder);

    if (activeCycleItems.length > 0) {
      const existingCodes = new Set(
        activeCycleItems.map((it) => it.code.toLowerCase())
      );
      const extras = bankCustomItems.filter(
        (it) => !existingCodes.has(it.code.toLowerCase())
      );
      return [...activeCycleItems, ...extras];
    }

    return [
      ...getDefaultItemsForInstrument(
        activeInstrument,
        firebaseUser?.uid || 'system'
      ),
      ...bankCustomItems,
    ];
  }, [activeCycleItems, itemsList, activeInstrument, firebaseUser?.uid]);

  const activeCycleRisks = useMemo(() => {
    if (!activeCycleId) return [];
    const scopedOrder = new Map<string, number>();
    scopedItems.forEach((it, idx) => scopedOrder.set(it.code, idx));

    return riskItemsList
      .filter((r) => {
        if (
          r.instrumentId !== activeInstrument ||
          (r.cycleId || DEFAULT_CYCLE_ID) !== activeCycleId
        ) {
          return false;
        }
        if (r.indikatorTerkait) {
          return scopedOrder.has(r.indikatorTerkait);
        }
        return Boolean(r.isCustom);
      })
      .sort((a, b) => {
        const aOrd = a.indikatorTerkait
          ? (scopedOrder.get(a.indikatorTerkait) ?? 9999)
          : 9999 + a.sortOrder;
        const bOrd = b.indikatorTerkait
          ? (scopedOrder.get(b.indikatorTerkait) ?? 9999)
          : 9999 + b.sortOrder;
        if (aOrd !== bOrd) return aOrd - bOrd;
        return a.sortOrder - b.sortOrder;
      });
  }, [riskItemsList, activeInstrument, activeCycleId, scopedItems]);

  const cyclesForInstrument: CycleSummaryEntry[] = useMemo(() => {
    return sessionsForInstrument.map((sess) => {
      const cId = sess.cycleId || DEFAULT_CYCLE_ID;
      const cItems = itemsList.filter(
        (it) =>
          it.instrumentId === activeInstrument &&
          (it.cycleId || DEFAULT_CYCLE_ID) === cId
      );
      return {
        cycleId: cId,
        session: sess,
        totalCount: cItems.length,
        selectedCount: cItems.filter((it) => it.isAudited !== false).length,
      };
    });
  }, [sessionsForInstrument, itemsList, activeInstrument]);

  const stats = useMemo(() => {
    return computeInstrumentStats(activeInstrument, scopedItems);
  }, [activeInstrument, scopedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return instrumentBankItems.filter((item) => {
      const effectivePj = resolveEffectivePj(item);
      if (groupFilter !== 'ALL' && item.groupId !== groupFilter) return false;
      if (pjFilter !== 'ALL' && effectivePj !== pjFilter) return false;
      if (
        activeConfig.hasSasaranFilter &&
        sasaranFilter !== 'ALL' &&
        item.sasaran !== sasaranFilter
      ) {
        return false;
      }
      if (statusFilter !== 'ALL') {
        if (statusFilter === 'BELUM_DIISI') {
          if (item.status && STATUS_CATEGORIES.includes(item.status)) return false;
        } else if (item.status !== statusFilter) {
          return false;
        }
      }
      if (q) {
        const hay = [
          item.code,
          item.groupId,
          item.groupName,
          String(item.indikatorNo),
          item.indikatorJudul,
          item.aspek,
          item.sumberData,
          item.sasaran,
          item.targetTerakreditasi,
          item.targetUnggul,
          item.status,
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
  }, [
    instrumentBankItems,
    groupFilter,
    pjFilter,
    sasaranFilter,
    statusFilter,
    searchQuery,
    activeConfig.hasSasaranFilter,
  ]);

  const atlCount = useMemo(
    () =>
      scopedItems.filter((it) =>
        it.pencapaianTargetAkhir
          ? it.pencapaianTargetAkhir === 'BELUM'
          : it.status === 'Tidak mencapai target'
      ).length,
    [scopedItems]
  );

  const improvementCount = useMemo(
    () =>
      scopedItems.filter((it) => {
        if (it.pencapaianTargetAkhir === 'BELUM') return false;
        if (it.pencapaianTargetAkhir === 'TERCAPAI') return true;
        return (
          it.status === 'mencapai target unggul' ||
          it.status === 'melampaui target unggul'
        );
      }).length,
    [scopedItems]
  );

  // Handlers
  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
      setHasSelectedInstrument(false);
      addToast('Berhasil masuk ke SI-AMI Terpadu STAIIS.', 'success');
    } catch (error) {
      console.error('Login error:', error);
      addToast('Gagal masuk dengan akun Google. Silakan coba lagi.', 'error');
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      setHasSelectedInstrument(false);
      setActiveTab('beranda');
      addToast('Anda telah keluar dari sesi AMI.', 'info');
    } catch (error) {
      console.error('Sign out error:', error);
    }
  };

  const handleEnterInstrument = (
    nextInst: InstrumentId,
    targetTab: WorkspaceTab = 'beranda'
  ) => {
    setActiveInstrument(nextInst);
    setHasSelectedInstrument(true);
    setActiveTab(targetTab);
    setGroupFilter('ALL');
    setPjFilter('ALL');
    setSasaranFilter('ALL');
    setStatusFilter('ALL');
    setSearchQuery('');
    setMobileMenuOpen(false);
    addToast(`Membuka instrumen ${INSTRUMENT_CONFIGS[nextInst].codeLabel}`, 'info');
  };

  const handleSwitchInstrument = (nextInst: InstrumentId) => {
    if (nextInst === activeInstrument) return;
    setActiveInstrument(nextInst);
    setGroupFilter('ALL');
    setPjFilter('ALL');
    setSasaranFilter('ALL');
    setStatusFilter('ALL');
    setSearchQuery('');
    addToast(`Beralih ke ${INSTRUMENT_CONFIGS[nextInst].shortLabel}`, 'info');
  };

  const handleUpdateItemField = async (
    itemId: string,
    field:
      | 'targetSiklus'
      | 'realisasi'
      | 'evidenceLink'
      | 'catatanRtl'
      | 'status'
      | 'pic'
      | 'targetWaktu'
      | 'statusRtl',
    value: string
  ) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm && (field === 'targetSiklus' || field === 'pic')) {
      addToast(
        'Hanya Operator LPM yang dapat mengubah Target Siklus atau Penanggung Jawab (PJ).',
        'warning'
      );
      return;
    }
    if (!activeCycleId || activeCycleItems.length === 0) {
      addToast('Buat siklus audit baru di menu Siklus terlebih dahulu.', 'warning');
      return;
    }
    const maxLenMap: Record<typeof field, number> = {
      targetSiklus: 1000,
      realisasi: 4000,
      evidenceLink: 1000,
      catatanRtl: 4000,
      status: 60,
      pic: 200,
      targetWaktu: 30,
      statusRtl: 40,
    };
    const sanitized = value.slice(0, maxLenMap[field]);
    const path = `auditItems/${itemId}`;
    try {
      await updateDoc(doc(db, 'auditItems', itemId), {
        [field]: sanitized,
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });

      if (field === 'pic' && isOperatorLpm) {
        const updatedItem = itemsList.find((it) => it.id === itemId);
        if (updatedItem) {
          const linkedRisks = activeCycleRisks.filter(
            (r) =>
              r.indikatorTerkait === updatedItem.code && r.pic !== sanitized
          );
          for (const risk of linkedRisks) {
            await updateDoc(doc(db, 'riskItems', risk.id), {
              pic: sanitized,
              updatedBy: firebaseUser.uid,
              updatedAt: serverTimestamp(),
            });
          }
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleApplyAiAuditResult = async (
    itemId: string,
    payload: {
      realisasi: string;
      status: StatusCapaian;
      catatanRtl?: string;
    }
  ) => {
    if (!firebaseUser) return;
    if (!activeCycleId || activeCycleItems.length === 0) {
      addToast('Buat siklus audit baru di menu Siklus terlebih dahulu.', 'warning');
      return;
    }
    const path = `auditItems/${itemId}`;
    const updatePayload: Record<string, unknown> = {
      realisasi: payload.realisasi.slice(0, 4000),
      status:
        payload.status !== '' && STATUS_CATEGORIES.includes(payload.status)
          ? payload.status
          : '',
      updatedBy: firebaseUser.uid,
      updatedAt: serverTimestamp(),
    };
    if (payload.catatanRtl !== undefined) {
      updatePayload.catatanRtl = payload.catatanRtl.slice(0, 4000);
    }
    try {
      await updateDoc(doc(db, 'auditItems', itemId), updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleUpdatePersentaseTargetAkhir = async (
    itemId: string,
    value: number | null
  ) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Penilaian Target Akhir hanya dapat diubah oleh Operator LPM.', 'warning');
      return;
    }
    const path = `auditItems/${itemId}`;
    try {
      await updateDoc(doc(db, 'auditItems', itemId), {
        persentaseTargetAkhir:
          value === null
            ? deleteField()
            : Math.min(100, Math.max(0, Math.round(value))),
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleUpdateRtmDecision = async (
    itemId: string,
    pencapaianTargetAkhir: PencapaianTargetAkhir,
    keputusanRtm: KeputusanRtm
  ) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Keputusan RTM hanya dapat ditetapkan oleh Operator LPM.', 'warning');
      return;
    }
    const path = `auditItems/${itemId}`;
    try {
      await updateDoc(doc(db, 'auditItems', itemId), {
        pencapaianTargetAkhir,
        keputusanRtm,
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleBulkApplyRtmRecommendations = async (
    updates: Array<{
      id: string;
      persentaseTargetAkhir: number;
      pencapaianTargetAkhir: Exclude<PencapaianTargetAkhir, ''>;
      keputusanRtm: Exclude<KeputusanRtm, ''>;
    }>
  ) => {
    if (!firebaseUser || updates.length === 0) return;
    if (!isOperatorLpm) {
      addToast('Keputusan RTM massal hanya tersedia untuk Operator LPM.', 'warning');
      return;
    }
    setIsMutating(true);
    try {
      const chunkSize = 400;
      for (let i = 0; i < updates.length; i += chunkSize) {
        const slice = updates.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const entry of slice) {
          batch.update(doc(db, 'auditItems', entry.id), {
            persentaseTargetAkhir: Math.min(
              100,
              Math.max(0, Math.round(entry.persentaseTargetAkhir))
            ),
            pencapaianTargetAkhir: entry.pencapaianTargetAkhir,
            keputusanRtm: entry.keputusanRtm,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }
      addToast(
        `Rekomendasi RTM otomatis diterapkan pada ${updates.length} indikator.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'auditItems/rtm-bulk');
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveSessionMetadata = async (updates: Partial<AuditSession>) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Pengaturan metadata siklus hanya tersedia untuk Operator LPM.', 'warning');
      return;
    }
    setIsMutating(true);
    const sessionDocId =
      activeSession.id || toCycleSessionDocId(activeInstrument, activeCycleId);
    const path = `auditSessions/${sessionDocId}`;
    const existingSess = sessionsForInstrument.find(
      (s) => s.id === sessionDocId
    );
    try {
      const payload = {
        tahunAkademik: (updates.tahunAkademik || activeSession.tahunAkademik).slice(0, 120),
        tanggalAudit: (updates.tanggalAudit || activeSession.tanggalAudit).slice(0, 30),
        ketuaAuditor: (updates.ketuaAuditor || activeSession.ketuaAuditor).slice(0, 150),
        anggotaAuditor: (updates.anggotaAuditor ?? activeSession.anggotaAuditor).slice(0, 250),
        kaprodiAuditee: (updates.kaprodiAuditee || activeSession.kaprodiAuditee).slice(0, 150),
        statusDokumen: updates.statusDokumen || activeSession.statusDokumen,
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      };

      if (existingSess) {
        await updateDoc(doc(db, 'auditSessions', sessionDocId), payload);
      } else {
        const createPayload: Record<string, unknown> = {
          orgId: ORG_ID,
          instrumentId: activeInstrument,
          ...payload,
        };
        if (activeCycleId !== DEFAULT_CYCLE_ID) {
          createPayload.cycleId = activeCycleId;
          createPayload.isActiveCycle = true;
        }
        await setDoc(doc(db, 'auditSessions', sessionDocId), createPayload);
      }
      addToast('Metadata siklus audit berhasil disimpan.', 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      setIsMutating(false);
    }
  };

  const handleSelectCycle = async (
    cycleId: string,
    setAsActiveInDb = false
  ) => {
    setSelectedCycleByInstrument((prev) => ({
      ...prev,
      [activeInstrument]: cycleId,
    }));
    setGroupFilter('ALL');
    setPjFilter('ALL');
    setSasaranFilter('ALL');
    setStatusFilter('ALL');
    setSearchQuery('');

    if (setAsActiveInDb && firebaseUser) {
      if (!isOperatorLpm) {
        addToast('Hanya Operator LPM yang dapat mengaktifkan siklus di sistem.', 'warning');
        return;
      }
      setIsMutating(true);
      try {
        const batch = writeBatch(db);
        let ops = 0;
        for (const sess of sessionsForInstrument) {
          const sCycleId = sess.cycleId || DEFAULT_CYCLE_ID;
          const shouldBeActive = sCycleId === cycleId;
          if (sess.isActiveCycle !== shouldBeActive) {
            batch.update(doc(db, 'auditSessions', sess.id), {
              isActiveCycle: shouldBeActive,
              updatedBy: firebaseUser.uid,
              updatedAt: serverTimestamp(),
            });
            ops += 1;
          }
        }
        if (ops > 0) {
          await batch.commit();
        }
        addToast('Siklus audit aktif berhasil diganti.', 'success');
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `auditSessions/${activeInstrument}`);
      } finally {
        setIsMutating(false);
      }
    }
  };

  const handleSaveIndicatorScope = async (
    updates: Array<{ id: string; isAudited: boolean; targetSiklus: string; pic: string }>
  ) => {
    if (!firebaseUser || updates.length === 0) return;
    if (!isOperatorLpm) {
      addToast('Pengaturan lingkup indikator siklus hanya tersedia untuk Operator LPM.', 'warning');
      return;
    }
    setIsMutating(true);
    try {
      const itemById = new Map(activeCycleItems.map((it) => [it.id, it]));
      const existingCycleRisks = riskItemsList.filter(
        (r) =>
          r.instrumentId === activeInstrument &&
          (r.cycleId || DEFAULT_CYCLE_ID) === activeCycleId
      );
      const coveredIndicators = new Set(
        existingCycleRisks.map((r) => r.indikatorTerkait).filter(Boolean)
      );
      const existingDocIds = new Set(riskItemsList.map((r) => r.id));

      type BatchOp =
        | { kind: 'update'; ref: ReturnType<typeof doc>; data: Record<string, unknown> }
        | { kind: 'set'; ref: ReturnType<typeof doc>; data: Record<string, unknown> };

      const ops: BatchOp[] = [];
      for (const entry of updates) {
        const sanitizedPic = entry.pic.slice(0, 200);
        ops.push({
          kind: 'update',
          ref: doc(db, 'auditItems', entry.id),
          data: {
            isAudited: entry.isAudited,
            targetSiklus: entry.targetSiklus.slice(0, 1000),
            pic: sanitizedPic,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          },
        });

        if (entry.isAudited) {
          const item = itemById.get(entry.id);
          if (item && !coveredIndicators.has(item.code)) {
            const nextRisk = buildDefaultRiskForAuditItem(
              {
                ...item,
                isAudited: true,
                targetSiklus: entry.targetSiklus.slice(0, 1000),
                pic: sanitizedPic,
              },
              firebaseUser.uid,
              activeCycleId,
              item.sortOrder
            );
            if (!existingDocIds.has(nextRisk.id)) {
              const { id: riskDocId, ...rFields } = nextRisk;
              ops.push({
                kind: 'set',
                ref: doc(db, 'riskItems', riskDocId),
                data: {
                  ...rFields,
                  updatedAt: serverTimestamp(),
                },
              });
              existingDocIds.add(riskDocId);
              coveredIndicators.add(item.code);
            }
          }
        }
      }

      const chunkSize = 400;
      for (let i = 0; i < ops.length; i += chunkSize) {
        const slice = ops.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const op of slice) {
          if (op.kind === 'update') {
            batch.update(op.ref, op.data);
          } else {
            batch.set(op.ref, op.data);
          }
        }
        await batch.commit();
      }
      addToast(
        `Pengaturan lingkup, target siklus, dan sinkronisasi Manajemen Risiko diperbarui (${updates.length} indikator).`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'auditItems/scope');
    } finally {
      setIsMutating(false);
    }
  };

  const markInstrumentsCleared = (targets: InstrumentId[], cleared: boolean) => {
    setClearedInstruments((prev) => {
      const nextSet = new Set(prev);
      for (const id of targets) {
        if (cleared) {
          nextSet.add(id);
        } else {
          nextSet.delete(id);
        }
      }
      const nextArr = Array.from(nextSet);
      saveClearedInstruments(nextArr);
      return nextArr;
    });
  };

  const handleRestoreDefaultCycle = async () => {
    if (!isOperatorLpm) {
      addToast('Fitur ini hanya tersedia untuk Operator LPM.', 'warning');
      return;
    }
    markInstrumentsCleared([activeInstrument], false);
    addToast(`Menyiapkan siklus template awal ${activeConfig.shortLabel}...`, 'info');
  };

  const handleDeleteSingleCycle = async (entry: CycleSummaryEntry) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat menghapus siklus audit.', 'warning');
      return;
    }
    setIsMutating(true);
    const targetCycleId = entry.cycleId || DEFAULT_CYCLE_ID;
    const remainingSessions = sessionsForInstrument.filter(
      (s) => (s.cycleId || DEFAULT_CYCLE_ID) !== targetCycleId
    );
    const willBeEmpty = remainingSessions.length === 0;
    if (willBeEmpty) {
      markInstrumentsCleared([activeInstrument], true);
    }

    try {
      const refsToDelete: ReturnType<typeof doc>[] = [];
      for (const s of sessionsForInstrument) {
        if ((s.cycleId || DEFAULT_CYCLE_ID) === targetCycleId) {
          refsToDelete.push(doc(db, 'auditSessions', s.id));
        }
      }
      for (const it of itemsList) {
        if (
          it.instrumentId === activeInstrument &&
          (it.cycleId || DEFAULT_CYCLE_ID) === targetCycleId
        ) {
          refsToDelete.push(doc(db, 'auditItems', it.id));
        }
      }
      for (const r of riskItemsList) {
        if (
          r.instrumentId === activeInstrument &&
          (r.cycleId || DEFAULT_CYCLE_ID) === targetCycleId
        ) {
          refsToDelete.push(doc(db, 'riskItems', r.id));
        }
      }

      const chunkSize = 400;
      for (let i = 0; i < refsToDelete.length; i += chunkSize) {
        const slice = refsToDelete.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const ref of slice) {
          batch.delete(ref);
        }
        await batch.commit();
      }

      if (!willBeEmpty && activeCycleId === targetCycleId) {
        const nextSession = remainingSessions[0];
        const nextCycleId = nextSession.cycleId || DEFAULT_CYCLE_ID;
        setSelectedCycleByInstrument((prev) => ({
          ...prev,
          [activeInstrument]: nextCycleId,
        }));
        if (!nextSession.isActiveCycle) {
          await updateDoc(doc(db, 'auditSessions', nextSession.id), {
            isActiveCycle: true,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        }
      } else if (willBeEmpty) {
        setSelectedCycleByInstrument((prev) => {
          const next = { ...prev };
          delete next[activeInstrument];
          return next;
        });
      }

      setDeleteCycleModalState(null);
      addToast(
        willBeEmpty
          ? `Siklus "${entry.session.tahunAkademik}" dihapus. Silakan klik "Buat Siklus Audit Baru".`
          : `Siklus "${entry.session.tahunAkademik}" berhasil dihapus.`,
        'success'
      );
    } catch (error) {
      if (willBeEmpty) {
        markInstrumentsCleared([activeInstrument], false);
      }
      handleFirestoreError(error, OperationType.DELETE, `auditSessions/${entry.session.id}`);
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteAllCycles = async (includeAllInstruments: boolean) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat menghapus seluruh siklus.', 'warning');
      return;
    }
    const targets: InstrumentId[] = includeAllInstruments
      ? [...INSTRUMENT_ORDER]
      : [activeInstrument];
    const targetSet = new Set<InstrumentId>(targets);

    setIsMutating(true);
    markInstrumentsCleared(targets, true);

    try {
      const refsToDelete: ReturnType<typeof doc>[] = [];
      for (const s of allSessions) {
        if (targetSet.has(s.instrumentId)) {
          refsToDelete.push(doc(db, 'auditSessions', s.id));
        }
      }
      for (const it of itemsList) {
        if (
          targetSet.has(it.instrumentId) &&
          it.cycleId !== BANK_DATA_CYCLE_ID
        ) {
          refsToDelete.push(doc(db, 'auditItems', it.id));
        }
      }
      for (const r of riskItemsList) {
        if (targetSet.has(r.instrumentId)) {
          refsToDelete.push(doc(db, 'riskItems', r.id));
        }
      }

      const chunkSize = 400;
      for (let i = 0; i < refsToDelete.length; i += chunkSize) {
        const slice = refsToDelete.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const ref of slice) {
          batch.delete(ref);
        }
        await batch.commit();
      }

      setSelectedCycleByInstrument((prev) => {
        const next = { ...prev };
        for (const id of targets) {
          delete next[id];
        }
        return next;
      });
      setDeleteCycleModalState(null);
      addToast(
        includeAllInstruments
          ? 'Seluruh siklus pada 3 ruang audit telah dihapus. Anda dapat langsung membuat siklus baru.'
          : `Seluruh siklus ${activeConfig.shortLabel} telah dihapus. Silakan buat siklus baru.`,
        'success'
      );
    } catch (error) {
      markInstrumentsCleared(targets, false);
      handleFirestoreError(error, OperationType.DELETE, 'auditSessions/clear-all');
    } finally {
      setIsMutating(false);
    }
  };

  const handleCreateNewCycle = async (draft: NewCycleDraft) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat membuat siklus audit baru.', 'warning');
      return;
    }
    setIsMutating(true);
    markInstrumentsCleared([activeInstrument], false);
    const cycleId = `siklus_${Date.now().toString(36)}`;
    const sessionDocId = toCycleSessionDocId(activeInstrument, cycleId);

    try {
      type BatchOp =
        | { kind: 'update'; ref: ReturnType<typeof doc>; data: Record<string, unknown> }
        | { kind: 'set'; ref: ReturnType<typeof doc>; data: Record<string, unknown> };

      const ops: BatchOp[] = [];

      for (const sess of sessionsForInstrument) {
        if (sess.isActiveCycle) {
          ops.push({
            kind: 'update',
            ref: doc(db, 'auditSessions', sess.id),
            data: {
              isActiveCycle: false,
              updatedBy: firebaseUser.uid,
              updatedAt: serverTimestamp(),
            },
          });
        }
      }

      ops.push({
        kind: 'set',
        ref: doc(db, 'auditSessions', sessionDocId),
        data: {
          orgId: ORG_ID,
          instrumentId: activeInstrument,
          cycleId,
          isActiveCycle: true,
          tahunAkademik: draft.tahunAkademik,
          tanggalAudit: draft.tanggalAudit,
          ketuaAuditor: draft.ketuaAuditor,
          anggotaAuditor: draft.anggotaAuditor,
          kaprodiAuditee: draft.kaprodiAuditee,
          statusDokumen: 'Draft Desk Evaluation',
          updatedBy: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        },
      });

      const currentByCode = new Map<string, AuditItem>();
      for (const it of activeCycleItems) {
        currentByCode.set(it.code, it);
      }

      const currentCycleRiskByIndicator = new Map<string, RiskItem>();
      for (const r of riskItemsList) {
        if (
          r.instrumentId === activeInstrument &&
          (r.cycleId || DEFAULT_CYCLE_ID) === activeCycleId &&
          r.indikatorTerkait
        ) {
          currentCycleRiskByIndicator.set(r.indikatorTerkait, r);
        }
      }

      const templateItems = getDefaultItemsForInstrument(
        activeInstrument,
        firebaseUser.uid,
        cycleId
      );
      const templateCodeSet = new Set(
        templateItems.map((t) => t.code.toLowerCase())
      );
      const extraCustomSources = [
        ...activeCycleItems.filter((it) => it.isCustom),
        ...itemsList.filter(
          (it) =>
            it.instrumentId === activeInstrument &&
            it.cycleId === BANK_DATA_CYCLE_ID &&
            it.isCustom
        ),
      ];
      const extraCustomMap = new Map<string, AuditItem>();
      for (const src of extraCustomSources) {
        const key = src.code.toLowerCase();
        if (!templateCodeSet.has(key) && !extraCustomMap.has(key)) {
          extraCustomMap.set(key, src);
        }
      }
      const combinedTemplates = [
        ...templateItems,
        ...Array.from(extraCustomMap.values()).map((src, idx) =>
          clampAuditItem({
            ...src,
            id: toCycleItemDocId(activeInstrument, src.code, cycleId),
            cycleId,
            sortOrder: templateItems.length + idx + 1,
            updatedBy: firebaseUser.uid,
          })
        ),
      ];

      for (const tpl of combinedTemplates) {
        const { id: itemDocId, ...fields } = tpl;
        const prevItem = currentByCode.get(tpl.code);

        const isAudited =
          draft.scopeMode === 'ALL'
            ? true
            : draft.scopeMode === 'EMPTY'
              ? false
              : prevItem
                ? prevItem.isAudited !== false
                : true;

        const nextFields =
          draft.evaluationMode === 'COPY_CURRENT' && prevItem
            ? {
                ...fields,
                isAudited,
                targetSiklus: prevItem.targetSiklus || '',
                ...(typeof prevItem.persentaseTargetAkhir === 'number'
                  ? {
                      persentaseTargetAkhir: Math.min(
                        100,
                        Math.max(0, Math.round(prevItem.persentaseTargetAkhir))
                      ),
                    }
                  : {}),
                pencapaianTargetAkhir: prevItem.pencapaianTargetAkhir || '',
                keputusanRtm: prevItem.keputusanRtm || '',
                status: prevItem.status,
                realisasi: prevItem.realisasi,
                evidenceLink: prevItem.evidenceLink,
                catatanRtl: prevItem.catatanRtl,
                pic: prevItem.pic,
                targetWaktu: prevItem.targetWaktu,
                statusRtl: prevItem.statusRtl,
              }
            : {
                ...fields,
                isAudited,
                targetSiklus: '',
                pencapaianTargetAkhir: '' as PencapaianTargetAkhir,
                keputusanRtm: '' as KeputusanRtm,
                status: '' as StatusCapaian,
                realisasi: '',
                evidenceLink: '',
                catatanRtl: '',
                statusRtl: 'Belum Mulai' as StatusRtl,
              };

        ops.push({
          kind: 'set',
          ref: doc(db, 'auditItems', itemDocId),
          data: {
            ...nextFields,
            updatedAt: serverTimestamp(),
          },
        });

        // Hanya indikator yang terpilih pada siklus baru yang masuk ke Manajemen Risiko
        if (isAudited) {
          const itemForRisk: AuditItem = {
            id: itemDocId,
            ...nextFields,
            pencapaianTargetAkhir: (nextFields.pencapaianTargetAkhir ||
              '') as PencapaianTargetAkhir,
            keputusanRtm: (nextFields.keputusanRtm || '') as KeputusanRtm,
            updatedAt: null,
          };
          const tplRisk = buildDefaultRiskForAuditItem(
            itemForRisk,
            firebaseUser.uid,
            cycleId,
            tpl.sortOrder
          );
          const { id: riskDocId, ...rFields } = tplRisk;
          const prevRisk = currentCycleRiskByIndicator.get(tpl.code);

          const nextRiskFields =
            draft.evaluationMode === 'COPY_CURRENT' && prevRisk
              ? {
                  ...rFields,
                  kategoriRisiko: prevRisk.kategoriRisiko || rFields.kategoriRisiko,
                  sptTerdampak: prevRisk.sptTerdampak || rFields.sptTerdampak,
                  unitKerja: prevRisk.unitKerja,
                  riskOwner: prevRisk.riskOwner,
                  pernyataanRisiko: prevRisk.pernyataanRisiko,
                  penyebabRisiko: prevRisk.penyebabRisiko,
                  dampakRisiko: prevRisk.dampakRisiko,
                  pengendalianEksisting:
                    prevRisk.pengendalianEksisting || rFields.pengendalianEksisting,
                  kemungkinan: prevRisk.kemungkinan,
                  dampak: prevRisk.dampak,
                  rencanaMitigasi: prevRisk.rencanaMitigasi,
                  kemungkinanResidual: prevRisk.kemungkinanResidual,
                  dampakResidual: prevRisk.dampakResidual,
                  pic: prevRisk.pic,
                  targetWaktu: prevRisk.targetWaktu,
                  statusMitigasi: prevRisk.statusMitigasi,
                }
              : rFields;

          ops.push({
            kind: 'set',
            ref: doc(db, 'riskItems', riskDocId),
            data: {
              ...nextRiskFields,
              updatedAt: serverTimestamp(),
            },
          });
        }
      }

      const chunkSize = 400;
      for (let i = 0; i < ops.length; i += chunkSize) {
        const slice = ops.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const op of slice) {
          if (op.kind === 'update') {
            batch.update(op.ref, op.data);
          } else {
            batch.set(op.ref, op.data);
          }
        }
        await batch.commit();
      }
      setSelectedCycleByInstrument((prev) => ({
        ...prev,
        [activeInstrument]: cycleId,
      }));
      setGroupFilter('ALL');
      setPjFilter('ALL');
      setSasaranFilter('ALL');
      setStatusFilter('ALL');
      setSearchQuery('');
      setIsNewCycleModalOpen(false);
      setActiveTab('siklus');
      addToast(
        draft.scopeMode === 'EMPTY'
          ? `Siklus "${draft.tahunAkademik}" dibuat. Silakan centang indikator yang akan diaudit.`
          : `Siklus "${draft.tahunAkademik}" berhasil dibuat dan diaktifkan.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `auditSessions/${sessionDocId}`);
    } finally {
      setIsMutating(false);
    }
  };

  const buildCustomAuditItem = (
    draft: CustomIndicatorDraft,
    targetCycleId: string,
    sortOrder: number,
    isAudited: boolean
  ): Omit<AuditItem, 'updatedAt'> => {
    const docId = toCycleItemDocId(activeInstrument, draft.code, targetCycleId);
    const groupObj = activeConfig.groups.find((g) => g.id === draft.groupId);
    const indikatorNo =
      Number(draft.code.replace(/[^0-9]/g, '').slice(0, 3)) || sortOrder;

    const item = clampAuditItem({
      id: docId,
      orgId: ORG_ID,
      instrumentId: activeInstrument,
      code: draft.code,
      groupId: draft.groupId,
      groupName: groupObj ? `${groupObj.code}: ${groupObj.name}` : draft.groupId,
      indikatorNo,
      indikatorJudul: draft.indikatorJudul,
      aspek: draft.aspek,
      sumberData: draft.sumberData,
      sasaran: draft.sasaran,
      targetTerakreditasi: draft.targetTerakreditasi,
      targetUnggul: draft.targetUnggul,
      targetSiklus: draft.targetSiklus,
      status: '',
      realisasi: '',
      evidenceLink: '',
      catatanRtl: '',
      pic: draft.pic || activeConfig.defaultPic,
      targetWaktu: '2027-03-01',
      statusRtl: 'Belum Mulai',
      isCustom: true,
      isAudited,
      sortOrder,
      updatedBy: firebaseUser!.uid,
    });
    if (targetCycleId !== DEFAULT_CYCLE_ID) {
      item.cycleId = targetCycleId;
    }
    return item;
  };

  const handleCreateCustomIndicator = async (draft: CustomIndicatorDraft) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Penambahan indikator Bank Data hanya tersedia untuk Operator LPM.', 'warning');
      return;
    }
    setIsMutating(true);
    const hasCycle = Boolean(activeCycleId && activeCycleItems.length > 0);
    const targetCycleId = hasCycle ? activeCycleId : BANK_DATA_CYCLE_ID;
    const maxSort = instrumentBankItems.reduce(
      (acc, it) => Math.max(acc, it.sortOrder),
      0
    );
    const newItem = buildCustomAuditItem(
      draft,
      targetCycleId,
      maxSort + 1,
      hasCycle
    );
    const path = `auditItems/${newItem.id}`;

    try {
      const { id: _ignore, ...fields } = newItem;
      await setDoc(doc(db, 'auditItems', newItem.id), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
      setIsAddModalOpen(false);
      addToast(
        `Indikator "${draft.code}" berhasil ditambahkan ke Bank Data.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setIsMutating(false);
    }
  };

  const handleBulkCreateCustomIndicators = async (
    drafts: CustomIndicatorDraft[]
  ) => {
    if (!firebaseUser || drafts.length === 0) return;
    if (!isOperatorLpm) {
      addToast('Impor indikator Excel hanya tersedia untuk Operator LPM.', 'warning');
      return;
    }
    setIsMutating(true);
    const hasCycle = Boolean(activeCycleId && activeCycleItems.length > 0);
    const targetCycleId = hasCycle ? activeCycleId : BANK_DATA_CYCLE_ID;
    let nextSort = instrumentBankItems.reduce(
      (acc, it) => Math.max(acc, it.sortOrder),
      0
    );

    try {
      const prepared = drafts.map((draft) => {
        nextSort += 1;
        return buildCustomAuditItem(draft, targetCycleId, nextSort, hasCycle);
      });

      const chunkSize = 400;
      for (let i = 0; i < prepared.length; i += chunkSize) {
        const slice = prepared.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const item of slice) {
          const { id: docId, ...fields } = item;
          batch.set(doc(db, 'auditItems', docId), {
            ...fields,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }

      setIsAddModalOpen(false);
      addToast(
        `${prepared.length} indikator dari Excel berhasil ditambahkan ke Bank Data.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'auditItems/bulk-excel');
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteCustomItem = async (item: AuditItem) => {
    if (!firebaseUser || !item.isCustom) return;
    if (!isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat menghapus indikator.', 'warning');
      return;
    }
    const path = `auditItems/${item.id}`;
    try {
      await deleteDoc(doc(db, 'auditItems', item.id));
      addToast(`Sub-indikator custom "${item.code}" dihapus.`, 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // Risk Management CRUD Handlers
  const handleUpdateRiskField = async (
    riskId: string,
    field: EditableRiskTextField,
    value: string
  ) => {
    if (!firebaseUser) return;
    const allowedDivisionRiskFields: EditableRiskTextField[] = [
      'penyebabRisiko',
      'dampakRisiko',
      'pengendalianEksisting',
      'rencanaMitigasi',
      'targetWaktu',
      'statusMitigasi',
    ];
    if (!isOperatorLpm && !allowedDivisionRiskFields.includes(field)) {
      addToast(
        'Identitas risiko dan PJ risiko hanya dapat diubah oleh Operator LPM.',
        'warning'
      );
      return;
    }
    const maxLenMap: Record<EditableRiskTextField, number> = {
      indikatorTerkait: 64,
      kategoriRisiko: 120,
      sptTerdampak: 200,
      unitKerja: 150,
      riskOwner: 150,
      pernyataanRisiko: 1000,
      penyebabRisiko: 1000,
      dampakRisiko: 1000,
      pengendalianEksisting: 2000,
      rencanaMitigasi: 2000,
      pic: 200,
      targetWaktu: 30,
      statusMitigasi: 40,
    };
    const sanitized = value.slice(0, maxLenMap[field]);
    const path = `riskItems/${riskId}`;
    try {
      await updateDoc(doc(db, 'riskItems', riskId), {
        [field]: sanitized,
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleUpdateRiskScale = async (
    riskId: string,
    field: 'kemungkinan' | 'dampak' | 'kemungkinanResidual' | 'dampakResidual',
    value: number
  ) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Penilaian skor risiko hanya dapat diubah oleh Operator LPM.', 'warning');
      return;
    }
    const clamped = Math.min(5, Math.max(1, Math.round(value || 1)));
    const path = `riskItems/${riskId}`;
    try {
      await updateDoc(doc(db, 'riskItems', riskId), {
        [field]: clamped,
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  };

  const handleCreateCustomRisk = async (draft: CustomRiskDraft) => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat menambah item risiko baru.', 'warning');
      return;
    }
    setIsMutating(true);
    const safeCycle = activeCycleId || DEFAULT_CYCLE_ID;
    const docId = toCycleRiskDocId(activeInstrument, draft.kodeRisiko, safeCycle);
    const path = `riskItems/${docId}`;
    const maxSort = activeCycleRisks.reduce(
      (acc, r) => Math.max(acc, r.sortOrder),
      0
    );

    const newRisk = clampRiskItem({
      id: docId,
      orgId: ORG_ID,
      instrumentId: activeInstrument,
      cycleId: safeCycle,
      kodeRisiko: draft.kodeRisiko,
      indikatorTerkait: draft.indikatorTerkait,
      kategoriRisiko: draft.kategoriRisiko,
      sptTerdampak: draft.sptTerdampak,
      unitKerja: draft.unitKerja,
      riskOwner: draft.riskOwner,
      pernyataanRisiko: draft.pernyataanRisiko,
      penyebabRisiko: draft.penyebabRisiko,
      dampakRisiko: draft.dampakRisiko,
      pengendalianEksisting: draft.pengendalianEksisting,
      kemungkinan: draft.kemungkinan,
      dampak: draft.dampak,
      rencanaMitigasi: draft.rencanaMitigasi,
      kemungkinanResidual: Math.max(1, draft.kemungkinan - 1),
      dampakResidual: Math.max(1, draft.dampak - 1),
      pic: draft.pic,
      targetWaktu: draft.targetWaktu,
      statusMitigasi: 'Belum Dimitigasi',
      isCustom: true,
      sortOrder: maxSort + 1,
      updatedBy: firebaseUser.uid,
    });

    try {
      const { id: _ignore, ...fields } = newRisk;
      await setDoc(doc(db, 'riskItems', docId), {
        ...fields,
        updatedAt: serverTimestamp(),
      });
      setIsAddRiskModalOpen(false);
      addToast(`Risiko "${draft.kodeRisiko}" berhasil ditambahkan.`, 'success');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, path);
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteCustomRisk = async (item: RiskItem) => {
    if (!firebaseUser || !item.isCustom) return;
    if (!isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat menghapus item risiko.', 'warning');
      return;
    }
    const path = `riskItems/${item.id}`;
    try {
      await deleteDoc(doc(db, 'riskItems', item.id));
      addToast(`Risiko custom "${item.kodeRisiko}" dihapus.`, 'info');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, path);
    }
  };

  // Access Control Handlers (Operator LPM Only)
  const handleUpdateUserAccess = async (
    targetUser: UserProfile,
    nextRole: UserRole,
    nextUnitId: string
  ) => {
    if (!firebaseUser || !isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat mengubah hak akses akun.', 'warning');
      return;
    }
    const normalizedEmail = targetUser.email.trim().toLowerCase();
    if (normalizedEmail === BOOTSTRAP_ADMIN_EMAIL.toLowerCase()) {
      addToast('Akun Admin Utama LPM tidak dapat diturunkan hak aksesnya.', 'warning');
      return;
    }

    setIsMutating(true);
    try {
      const resolvedUnit = nextRole === 'ADMIN' ? 'LPM' : nextUnitId || 'PENDING';
      const userPayload: Record<string, unknown> = {
        name: (targetUser.name || normalizedEmail || 'Pengguna').slice(0, 120),
        email: normalizedEmail.slice(0, 160),
        role: nextRole,
        unitId: resolvedUnit.slice(0, 64),
      };
      if (nextRole !== 'ADMIN' && targetUser.inviteId) {
        userPayload.inviteId = targetUser.inviteId;
      }

      await setDoc(doc(db, 'users', targetUser.uid), userPayload);

      if (nextRole === 'ADMIN') {
        await setDoc(doc(db, 'admins', targetUser.uid), {
          email: normalizedEmail.slice(0, 160),
          grantedAt: serverTimestamp(),
        });
      } else {
        try {
          await deleteDoc(doc(db, 'admins', targetUser.uid));
        } catch {
          // ignore if admin marker doc did not exist
        }
      }

      addToast(
        nextRole === 'ADMIN'
          ? `${targetUser.name} ditetapkan sebagai Operator LPM (Akses Penuh).`
          : isOfficialDivision(resolvedUnit)
            ? `${targetUser.name} ditetapkan ke bagian ${resolvedUnit}.`
            : `Akses ${targetUser.name} ditangguhkan.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${targetUser.uid}`);
    } finally {
      setIsMutating(false);
    }
  };

  const handleSaveEmailAssignment = async (payload: {
    email: string;
    displayName: string;
    assignedUnit: PjUnit;
    isActive: boolean;
  }) => {
    if (!firebaseUser || !isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat mendaftarkan email bagian.', 'warning');
      return;
    }
    const normalizedEmail = payload.email.trim().toLowerCase().slice(0, 160);
    if (!normalizedEmail || !normalizedEmail.includes('@')) return;

    setIsMutating(true);
    try {
      const assignmentId = await emailToAssignmentId(normalizedEmail);
      await setDoc(doc(db, 'unitAssignments', assignmentId), {
        email: normalizedEmail,
        displayName: (
          payload.displayName.trim() ||
          normalizedEmail.split('@')[0] ||
          'Pengelola Bagian'
        ).slice(0, 120),
        assignedUnit: payload.assignedUnit,
        role: 'AUDITEE',
        isActive: payload.isActive,
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });

      const matchedUser = allUsers.find(
        (u) =>
          u.email.trim().toLowerCase() === normalizedEmail &&
          u.email.trim().toLowerCase() !== BOOTSTRAP_ADMIN_EMAIL.toLowerCase() &&
          u.role !== 'ADMIN'
      );
      if (matchedUser && payload.isActive) {
        await setDoc(doc(db, 'users', matchedUser.uid), {
          name: (matchedUser.name || payload.displayName || normalizedEmail).slice(0, 120),
          email: normalizedEmail,
          role: 'AUDITEE',
          unitId: payload.assignedUnit,
          inviteId: assignmentId,
        });
      }

      addToast(
        `Email ${normalizedEmail} terdaftar untuk bagian ${payload.assignedUnit}.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'unitAssignments');
    } finally {
      setIsMutating(false);
    }
  };

  const handleToggleAssignmentActive = async (assignment: UnitAssignment) => {
    if (!firebaseUser || !isOperatorLpm) return;
    setIsMutating(true);
    try {
      await setDoc(doc(db, 'unitAssignments', assignment.id), {
        email: assignment.email.trim().toLowerCase().slice(0, 160),
        displayName: (assignment.displayName || assignment.email).slice(0, 120),
        assignedUnit: assignment.assignedUnit,
        role: assignment.role === 'ADMIN' ? 'ADMIN' : 'AUDITEE',
        isActive: !assignment.isActive,
        updatedBy: firebaseUser.uid,
        updatedAt: serverTimestamp(),
      });
      addToast(
        `Undangan ${assignment.email} ${!assignment.isActive ? 'diaktifkan' : 'dinonaktifkan'}.`,
        'info'
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `unitAssignments/${assignment.id}`
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleDeleteAssignment = async (assignment: UnitAssignment) => {
    if (!firebaseUser || !isOperatorLpm) return;
    setIsMutating(true);
    try {
      await deleteDoc(doc(db, 'unitAssignments', assignment.id));
      addToast(`Pendaftaran email ${assignment.email} dihapus.`, 'info');
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `unitAssignments/${assignment.id}`
      );
    } finally {
      setIsMutating(false);
    }
  };

  const handleNormalizeAllPj = async () => {
    if (!firebaseUser || !isOperatorLpm) return;
    setIsMutating(true);
    try {
      const updates: Array<{
        ref: ReturnType<typeof doc>;
        pic: PjUnit;
      }> = [];

      const normalizedItemPicByKey = new Map<string, PjUnit>();
      for (const item of itemsList) {
        const canonical = inferPjForAuditItem(item);
        normalizedItemPicByKey.set(
          `${item.instrumentId}::${item.cycleId || DEFAULT_CYCLE_ID}::${item.code}`,
          canonical
        );
        if (!(PJ_OPTIONS as readonly string[]).includes((item.pic || '').trim())) {
          updates.push({
            ref: doc(db, 'auditItems', item.id),
            pic: canonical,
          });
        }
      }

      for (const risk of riskItemsList) {
        if (!(PJ_OPTIONS as readonly string[]).includes((risk.pic || '').trim())) {
          const linkedKey = `${risk.instrumentId}::${risk.cycleId || DEFAULT_CYCLE_ID}::${risk.indikatorTerkait}`;
          const canonical =
            normalizedItemPicByKey.get(linkedKey) ||
            inferPjForAuditItem({
              code: risk.kodeRisiko,
              groupId: risk.kategoriRisiko || '',
              indikatorJudul: risk.pernyataanRisiko,
              aspek: `${risk.unitKerja} ${risk.riskOwner}`,
              pic: risk.pic,
            });
          updates.push({
            ref: doc(db, 'riskItems', risk.id),
            pic: canonical,
          });
        }
      }

      if (updates.length === 0) {
        addToast('Seluruh data PJ sudah sesuai 8 Bagian resmi.', 'info');
        return;
      }

      const chunkSize = 400;
      for (let i = 0; i < updates.length; i += chunkSize) {
        const slice = updates.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const u of slice) {
          batch.update(u.ref, {
            pic: u.pic,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        }
        await batch.commit();
      }

      addToast(
        `${updates.length} item berhasil disinkronkan ke 8 Bagian resmi.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, 'auditItems/normalize-pj');
    } finally {
      setIsMutating(false);
    }
  };

  const handleResetActiveInstrument = async () => {
    if (!firebaseUser) return;
    if (!isOperatorLpm) {
      addToast('Hanya Operator LPM yang dapat mereset instrumen.', 'warning');
      return;
    }
    setIsMutating(true);
    markInstrumentsCleared([activeInstrument], false);
    const targetCycleId = activeCycleId || DEFAULT_CYCLE_ID;
    try {
      const batch = writeBatch(db);
      const existingIds = new Set(activeCycleItems.map((it) => it.id));

      for (const item of activeCycleItems) {
        if (item.isCustom) {
          batch.delete(doc(db, 'auditItems', item.id));
        }
      }

      const defaultItems = getDefaultItemsForInstrument(
        activeInstrument,
        firebaseUser.uid,
        targetCycleId
      );

      for (const defItem of defaultItems) {
        const { id: itemDocId, ...fields } = defItem;
        const ref = doc(db, 'auditItems', itemDocId);
        if (existingIds.has(itemDocId)) {
          batch.update(ref, {
            isAudited: true,
            targetSiklus: '',
            persentaseTargetAkhir: deleteField(),
            pencapaianTargetAkhir: '',
            keputusanRtm: '',
            status: fields.status,
            realisasi: fields.realisasi,
            evidenceLink: fields.evidenceLink,
            catatanRtl: fields.catatanRtl,
            pic: fields.pic,
            targetWaktu: fields.targetWaktu,
            statusRtl: fields.statusRtl,
            updatedBy: firebaseUser.uid,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(ref, {
            ...fields,
            updatedAt: serverTimestamp(),
          });
        }
      }

      const isAdminUser = userProfile?.role === 'ADMIN';
      const existingSession = sessionsForInstrument.find(
        (s) => (s.cycleId || DEFAULT_CYCLE_ID) === targetCycleId
      );
      const defSession = getDefaultSessionForInstrument(
        activeInstrument,
        firebaseUser.uid,
        targetCycleId
      );
      const { id: sessId, ...sessFields } = defSession;

      if (!existingSession) {
        batch.set(doc(db, 'auditSessions', sessId), {
          ...sessFields,
          updatedAt: serverTimestamp(),
        });
      } else if (existingSession.statusDokumen !== 'Disahkan RTM' || isAdminUser) {
        batch.update(doc(db, 'auditSessions', sessId), {
          tahunAkademik: sessFields.tahunAkademik,
          tanggalAudit: sessFields.tanggalAudit,
          ketuaAuditor: sessFields.ketuaAuditor,
          anggotaAuditor: sessFields.anggotaAuditor,
          kaprodiAuditee: sessFields.kaprodiAuditee,
          statusDokumen: sessFields.statusDokumen,
          updatedBy: firebaseUser.uid,
          updatedAt: serverTimestamp(),
        });
      }

      const existingCycleRisks = riskItemsList.filter(
        (r) =>
          r.instrumentId === activeInstrument &&
          (r.cycleId || DEFAULT_CYCLE_ID) === targetCycleId
      );
      const existingRiskIds = new Set(existingCycleRisks.map((r) => r.id));
      const defRisks = defaultItems.map((defItem) =>
        buildDefaultRiskForAuditItem(
          {
            ...defItem,
            isAudited: true,
            updatedAt: null,
          } as AuditItem,
          firebaseUser.uid,
          targetCycleId,
          defItem.sortOrder
        )
      );
      const defRiskIdSet = new Set(defRisks.map((r) => r.id));
      for (const risk of existingCycleRisks) {
        if (risk.isCustom || !defRiskIdSet.has(risk.id)) {
          batch.delete(doc(db, 'riskItems', risk.id));
        }
      }
      for (const defRisk of defRisks) {
        const { id: rDocId, ...rFields } = defRisk;
        const rRef = doc(db, 'riskItems', rDocId);
        if (existingRiskIds.has(rDocId)) {
          batch.update(rRef, {
            ...rFields,
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.set(rRef, {
            ...rFields,
            updatedAt: serverTimestamp(),
          });
        }
      }

      await batch.commit();
      setIsResetModalOpen(false);
      addToast(
        `Data ${activeConfig.shortLabel} (${activeSession.tahunAkademik}) berhasil dikembalikan ke template awal.`,
        'success'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `auditItems/${activeInstrument}`);
    } finally {
      setIsMutating(false);
    }
  };

  // Contextual Export Action for each menu (except Beranda)
  const handleContextualExport = () => {
    if (activeTab === 'beranda') return;

    if (activeTab === 'instrumen') {
      exportInstrumenCsv(activeConfig, instrumentBankItems);
      addToast(
        `Bank Data Instrumen ${activeConfig.codeLabel} (${instrumentBankItems.length} butir) berhasil diekspor.`,
        'success'
      );
      return;
    }

    if (activeTab === 'siklus') {
      exportSiklusCsv(
        activeConfig,
        activeSession,
        activeCycleItems,
        activeCycleId
      );
      addToast(
        `Data Siklus ${activeSession.tahunAkademik} (${activeCycleItems.length} butir) berhasil diekspor.`,
        'success'
      );
      return;
    }

    if (activeTab === 'audit') {
      exportAuditCsv(activeConfig, activeSession, scopedItems, activeCycleId);
      addToast(
        `Data Pelaksanaan Audit ${activeConfig.codeLabel} (${scopedItems.length} butir) berhasil diekspor.`,
        'success'
      );
      return;
    }

    if (activeTab === 'manajemen-risiko') {
      exportManajemenRisikoCsv(
        activeConfig,
        activeSession,
        activeCycleRisks,
        activeCycleId
      );
      addToast(
        `Data Manajemen Risiko ${activeConfig.codeLabel} (${activeCycleRisks.length} risiko) berhasil diekspor.`,
        'success'
      );
      return;
    }

    if (activeTab === 'rtm') {
      exportRtmCsv(activeConfig, activeSession, scopedItems, activeCycleId);
      addToast(
        `Data Evaluasi & Keputusan RTM ${activeConfig.codeLabel} (${scopedItems.length} butir) berhasil diekspor.`,
        'success'
      );
      return;
    }

    if (activeTab === 'pengendalian-rtl') {
      const atlSubset = scopedItems.filter((item) => {
        if (item.pencapaianTargetAkhir === 'BELUM') return true;
        if (item.keputusanRtm === 'TINDAK_LANJUT_PEMENUHAN') return true;
        if (item.pencapaianTargetAkhir === 'TERCAPAI') return false;
        return (
          item.status === 'Tidak mencapai target' ||
          item.status === 'mencapai target terakreditasi'
        );
      });
      exportAtlCsv(activeConfig, activeSession, atlSubset, activeCycleId);
      addToast(
        `Data Pengendalian RTL (ATL) ${activeConfig.codeLabel} (${atlSubset.length} butir) berhasil diekspor.`,
        'success'
      );
      return;
    }

    if (activeTab === 'peningkatan-mutu') {
      const impSubset = scopedItems.filter((item) => {
        if (item.pencapaianTargetAkhir === 'BELUM') return false;
        if (item.pencapaianTargetAkhir === 'TERCAPAI') return true;
        return (
          item.status === 'mencapai target unggul' ||
          item.status === 'melampaui target unggul'
        );
      });
      exportPeningkatanMutuCsv(
        activeConfig,
        activeSession,
        impSubset,
        activeCycleId
      );
      addToast(
        `Data Peningkatan Mutu ${activeConfig.codeLabel} (${impSubset.length} butir) berhasil diekspor.`,
        'success'
      );
      return;
    }

    if (activeTab === 'ekspor-target-akhir') {
      exportTargetAkhirCompleteCsv(allInstrumentDatasets, 'SEMUA_3_INSTRUMEN');
      addToast(
        'Seluruh data sesuai Target Akhir (IAPT + IA ASH + IA PBA) berhasil diekspor.',
        'success'
      );
    }
  };

  // Loading Screen
  if (!authReady || (firebaseUser?.emailVerified && !profileReady)) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-10 h-10 rounded-xl bg-brand-900 text-gold-400 flex items-center justify-center mx-auto font-bold">
            AMI
          </div>
          <p className="text-xs font-medium text-slate-600">
            Menyiapkan Sistem Informasi AMI Terpadu STAIIS...
          </p>
        </div>
      </div>
    );
  }

  // Unauthenticated or Unverified View
  if (!firebaseUser || !firebaseUser.emailVerified) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
        <header className="bg-brand-950 text-white border-b border-brand-800">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-gold-400">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-sm sm:text-base font-bold font-display tracking-tight">
                  SI-AMI Terpadu STAI Imam Syafi&apos;i Cianjur
                </h1>
                <p className="text-[11px] text-emerald-200/90">
                  Lembaga Penjaminan Mutu (LPM) · Siklus PPEPP &amp; RTM
                </p>
              </div>
            </div>
            <span className="arabic-text text-base text-gold-400 font-bold hidden sm:inline">
              جامعة الإمام الشافعي - نظام ضمان الجودة
            </span>
          </div>
        </header>

        <main className="max-w-5xl w-full mx-auto px-4 sm:px-6 py-12 space-y-8">
          <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="text-xs font-bold uppercase tracking-wider text-brand-700">
                Sistem Audit Mutu Internal Terintegrasi · 3 Ruang Lingkup
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 font-display leading-tight">
                Satu Ruang Kerja AMI untuk AMI STAI, AMI Kinerja Prodi ASH, dan AMI Kinerja Prodi PBA
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">
                Digitalisasi siklus Audit Mutu Internal (AMI), penentuan target bertahap per siklus, manajemen risiko terintegrasi, evaluasi RTM menuju Target Akhir Unggul, pengendalian RTL/ATL, dan peningkatan mutu berkelanjutan tersinkronisasi di Firestore.
              </p>

              {firebaseUser && !firebaseUser.emailVerified && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs text-amber-900 font-medium">
                  Email akun Google Anda belum terverifikasi. Gunakan akun Google terverifikasi untuk mengakses database AMI.
                </div>
              )}

              <div className="pt-2 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={handleGoogleSignIn}
                  className="inline-flex items-center gap-2.5 px-5 py-3 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-sm font-semibold transition cursor-pointer disabled:opacity-50"
                >
                  <LogIn className="w-4 h-4 text-gold-400" />
                  {authBusy ? 'Menghubungkan ke Google...' : 'Masuk dengan Akun Google'}
                </button>
                {firebaseUser && (
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="px-4 py-3 rounded-xl border border-slate-300 text-slate-700 text-sm font-medium hover:bg-slate-50 cursor-pointer"
                  >
                    Ganti Akun
                  </button>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-brand-900">
                  <Building2 className="w-4 h-4 text-brand-700" />
                  1. AMI STAI
                </div>
                <p className="text-xs text-slate-600">
                  Audit Mutu Internal Tingkat Institusi STAI Imam Syafi&apos;i Cianjur · 6 Klaster Evaluasi Mutu.
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-brand-900">
                  <Scale className="w-4 h-4 text-brand-700" />
                  2. AMI Kinerja Prodi ASH
                </div>
                <p className="text-xs text-slate-600">
                  Audit Mutu Internal Kinerja Prodi S1 Ahwal Al-Syakhshiyyah · 6 Klaster Kinerja Program Studi.
                </p>
              </div>
              <div className="rounded-2xl bg-emerald-50/60 border border-emerald-200 p-4 space-y-1">
                <div className="flex items-center gap-2 text-xs font-bold text-brand-900">
                  <Languages className="w-4 h-4 text-brand-700" />
                  3. AMI Kinerja Prodi PBA
                </div>
                <p className="text-xs text-slate-700">
                  Audit Mutu Internal Kinerja Prodi S1 Pendidikan Bahasa Arab · 9 Kriteria, Rujukan DKPS, RTL RTM &amp; Peningkatan Mutu.
                </p>
              </div>
            </div>
          </div>
        </main>

        <footer className="bg-white border-t border-slate-200 py-4 px-4 text-center text-xs text-slate-500">
          &copy; 2026 Lembaga Penjaminan Mutu (LPM) · STAI Imam Syafi&apos;i Cianjur
        </footer>

        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </div>
    );
  }

  // Pending Division Assignment View (Signed in via Google, waiting for Operator LPM approval)
  if (isPendingDivisionApproval) {
    return (
      <div className="min-h-screen bg-slate-50 flex flex-col justify-between">
        <header className="bg-brand-950 text-white border-b border-brand-800">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center text-gold-400">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-sm font-bold font-display">
                  SI-AMI Terpadu STAI Imam Syafi&apos;i Cianjur
                </h1>
                <p className="text-[11px] text-emerald-200/85">
                  Verifikasi Penugasan Bagian / Divisi
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-semibold transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar
            </button>
          </div>
        </header>

        <main className="max-w-xl w-full mx-auto px-4 py-12">
          <div className="bg-white rounded-3xl border border-slate-200 p-8 text-center space-y-5 shadow-xs">
            <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
              <Clock className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-extrabold text-slate-900 font-display">
                Akun Menunggu Penetapan Bagian
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Akun Google Anda (<strong>{firebaseUser.displayName || firebaseUser.email}</strong> ·{' '}
                <span className="font-mono">{firebaseUser.email}</span>) sudah terdaftar di SI-AMI Terpadu.
              </p>
            </div>
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-left text-xs text-slate-700 space-y-2">
              <div className="flex items-center gap-2 font-bold text-brand-900">
                <ShieldCheck className="w-4 h-4 text-brand-700 shrink-0" />
                Langkah Selanjutnya
              </div>
              <p className="leading-relaxed">
                Silakan hubungi <strong>Operator LPM</strong> untuk menetapkan Bagian/Divisi resmi akun Anda (Ketua, LPM, LPPM, Bagian Akademik, Bagian Umum, Bagian Kemahasiswaan, Administrasi, atau Kepesantrenan). Halaman ini akan terbuka otomatis begitu akses ditetapkan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Keluar / Ganti Akun Google
            </button>
          </div>
        </main>

        <footer className="bg-white border-t border-slate-200 py-4 px-4 text-center text-xs text-slate-500">
          &copy; 2026 Lembaga Penjaminan Mutu (LPM) · STAI Imam Syafi&apos;i Cianjur
        </footer>
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </div>
    );
  }

  // Post-Login Step: Pemilihan Instrumen (IAPT, IA ASH, IA PBA)
  if (!hasSelectedInstrument) {
    return (
      <>
        <InstrumentSelector
          userProfile={userProfile}
          userDisplayName={firebaseUser.displayName || 'Auditor LPM'}
          summaries={instrumentCardSummaries}
          isLoadingData={!sessionsLoaded || !itemsLoaded || isSeeding}
          isOperatorLpm={isOperatorLpm}
          lockedDivision={userDivision}
          pendingUsersCount={pendingUsersCount}
          onSelectInstrument={(instId) => handleEnterInstrument(instId, 'beranda')}
          onOpenTargetAkhirExport={() =>
            handleEnterInstrument(activeInstrument, 'ekspor-target-akhir')
          }
          onOpenAccessManagement={
            isOperatorLpm ? () => setIsAccessModalOpen(true) : undefined
          }
          onSignOut={() => void handleSignOut()}
        />
        {isOperatorLpm && (
          <AccessManagementModal
            isOpen={isAccessModalOpen}
            users={allUsers}
            assignments={unitAssignments}
            nonStandardPjCount={nonStandardPjCount}
            isBusy={isMutating}
            onClose={() => setIsAccessModalOpen(false)}
            onUpdateUserAccess={handleUpdateUserAccess}
            onSaveEmailAssignment={handleSaveEmailAssignment}
            onToggleAssignmentActive={handleToggleAssignmentActive}
            onDeleteAssignment={handleDeleteAssignment}
            onNormalizeAllPj={handleNormalizeAllPj}
          />
        )}
        <ToastContainer
          toasts={toasts}
          onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
        />
      </>
    );
  }

  const activeDataset: TargetAkhirDatasetEntry = {
    config: activeConfig,
    session: activeSession,
    items: scopedItems,
    riskItems: activeCycleRisks,
  };

  const navItems: Array<{
    id: WorkspaceTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }> = [
    { id: 'beranda', label: 'Beranda', icon: <Home className="w-4 h-4 shrink-0" /> },
    ...(isOperatorLpm
      ? [
          {
            id: 'instrumen' as WorkspaceTab,
            label: 'Instrumen',
            icon: <TableProperties className="w-4 h-4 shrink-0" />,
            badge: instrumentBankItems.length,
          },
          {
            id: 'siklus' as WorkspaceTab,
            label: 'Siklus',
            icon: <SlidersHorizontal className="w-4 h-4 shrink-0" />,
          },
        ]
      : []),
    {
      id: 'audit',
      label: 'Audit',
      icon: <FileCheck2 className="w-4 h-4 shrink-0" />,
      badge: scopedItems.length,
    },
    {
      id: 'manajemen-risiko',
      label: 'Manajemen Risiko',
      icon: <ShieldAlert className="w-4 h-4 shrink-0" />,
      badge: activeCycleRisks.length,
    },
    {
      id: 'rtm',
      label: 'RTM',
      icon: <ClipboardCheck className="w-4 h-4 shrink-0" />,
    },
    {
      id: 'pengendalian-rtl',
      label: 'Pengendalian RTL (ATL)',
      icon: <AlertTriangle className="w-4 h-4 shrink-0" />,
      badge: atlCount,
    },
    {
      id: 'peningkatan-mutu',
      label: 'Peningkatan Mutu',
      icon: <TrendingUp className="w-4 h-4 shrink-0" />,
      badge: improvementCount,
    },
  ];

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Brand Header */}
      <div className="p-5 border-b border-white/10">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-white/10 border border-white/15 flex items-center justify-center text-gold-400 shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-bold font-display tracking-tight text-white truncate">
                SI-AMI STAIIS
              </div>
              <div className="text-[10px] text-emerald-200/80 uppercase tracking-wider truncate">
                LPM Audit Mutu
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 rounded-lg text-emerald-200 hover:bg-white/10 cursor-pointer"
            aria-label="Tutup menu"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Active Instrument Quick Switcher */}
        <div className="mt-4 pt-3 border-t border-white/10 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-emerald-200/75">Instrumen Aktif</span>
            <button
              type="button"
              onClick={() => {
                setHasSelectedInstrument(false);
                setMobileMenuOpen(false);
              }}
              className="inline-flex items-center gap-1 text-gold-400 hover:underline font-semibold cursor-pointer whitespace-nowrap"
            >
              <ArrowLeftRight className="w-3 h-3" />
              Pilih Ulang
            </button>
          </div>
          <div className="grid grid-cols-3 gap-1 bg-black/25 p-1 rounded-xl border border-white/10">
            {INSTRUMENT_ORDER.map((instId) => {
              const cfg = INSTRUMENT_CONFIGS[instId];
              const isSelected = activeInstrument === instId;
              const compactLabel =
                instId === 'IAPT'
                  ? 'AMI STAI'
                  : instId === 'IAPTS'
                    ? 'Prodi ASH'
                    : 'Prodi PBA';
              return (
                <button
                  key={instId}
                  type="button"
                  title={cfg.shortLabel}
                  onClick={() => handleSwitchInstrument(instId)}
                  className={`py-1.5 px-1 rounded-lg text-[10px] font-bold transition cursor-pointer whitespace-nowrap text-center truncate ${
                    isSelected
                      ? 'bg-gold-400 text-slate-950'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                >
                  {compactLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Primary Sidebar Menus */}
      <nav aria-label="Menu Utama AMI" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setActiveTab(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'bg-gold-500 text-slate-950 font-bold'
                  : 'text-emerald-100/90 hover:bg-white/10 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && (
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold tabular-nums shrink-0 ${
                    isActive
                      ? 'bg-slate-950/15 text-slate-950'
                      : 'bg-white/10 text-emerald-100'
                  }`}
                >
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}

        {/* Dedicated Target Akhir Export Menu */}
        <div className="pt-3 mt-3 border-t border-white/10 space-y-1">
          <div className="px-3 pb-1 text-[10px] font-bold uppercase tracking-wider text-emerald-200/60">
            Pelaporan Target Akhir
          </div>
          <button
            type="button"
            onClick={() => {
              setActiveTab('ekspor-target-akhir');
              setMobileMenuOpen(false);
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer whitespace-nowrap ${
              activeTab === 'ekspor-target-akhir'
                ? 'bg-gold-500 text-slate-950 font-bold'
                : 'text-emerald-100/90 hover:bg-white/10 hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-4 h-4 shrink-0" />
            <span className="truncate">Ekspor Target Akhir</span>
          </button>
        </div>
      </nav>

      {/* Sidebar Footer: User & Sync */}
      <div className="p-4 border-t border-white/10 space-y-3 text-xs">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="font-semibold text-white truncate">
              {userProfile?.name || firebaseUser.displayName || 'Pengguna'}
            </div>
            <div className="text-[10px] text-emerald-200/85 font-mono truncate">
              {isOperatorLpm
                ? 'Operator LPM (Akses Penuh)'
                : `Bagian: ${userDivision}`}
            </div>
          </div>
          <button
            type="button"
            onClick={handleSignOut}
            title="Keluar"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-emerald-100 transition cursor-pointer shrink-0"
            aria-label="Keluar dari akun Google"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="text-[10px] text-emerald-200/70 font-mono truncate">
          {isSeeding
            ? 'Menyiapkan data...'
            : lastSyncedAt
              ? `Sync Firestore ${lastSyncedAt}`
              : 'Firestore Real-Time'}
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex w-64 bg-brand-950 text-white shrink-0 flex-col sticky top-0 h-screen border-r border-brand-800 no-print">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-64 max-w-[85vw] bg-brand-950 text-white h-full flex flex-col z-10">
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Contextual Bar */}
        <header className="bg-white border-b border-slate-200 sticky top-0 z-30 no-print">
          <div className="px-4 sm:px-6 lg:px-8 h-auto min-h-16 py-2.5 flex flex-wrap items-center justify-between gap-4">
            {/* Left: Mobile trigger + Breadcrumb & Cycle Selector */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50 cursor-pointer shrink-0"
                aria-label="Buka navigasi samping"
              >
                <Menu className="w-4 h-4" />
              </button>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <span className="font-mono font-bold text-brand-900">
                    {activeConfig.codeLabel}
                  </span>
                  <span>/</span>
                  <span className="truncate">{activeConfig.shortLabel}</span>
                  <span>/</span>
                  <span className="font-semibold text-slate-900">
                    {MENU_META[activeTab].label}
                  </span>
                </div>

                {activeTab === 'instrumen' ? (
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 mt-0.5">
                    <span>
                      Bank Data Standar &amp; Tuntutan Mutu:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {instrumentBankItems.length}
                      </strong>{' '}
                      butir
                    </span>
                    <span className="text-slate-300">·</span>
                    <span className="truncate">{activeConfig.unitName}</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 mt-0.5">
                    <span className="inline-flex items-center gap-1.5">
                      Siklus:{' '}
                      {cyclesForInstrument.length > 1 ? (
                        <select
                          aria-label="Pilih siklus audit aktif"
                          value={activeCycleId}
                          onChange={(e) => {
                            void handleSelectCycle(e.target.value, false);
                          }}
                          className="rounded-md border border-slate-300 bg-slate-50 px-1.5 py-0.5 text-[11px] font-bold text-slate-900 focus:outline-none focus:border-brand-700 cursor-pointer"
                        >
                          {cyclesForInstrument.map((entry) => (
                            <option key={entry.cycleId} value={entry.cycleId}>
                              {entry.session.tahunAkademik} ({entry.selectedCount}/{entry.totalCount})
                            </option>
                          ))}
                        </select>
                      ) : (
                        <strong className="text-slate-900">
                          {activeSession.tahunAkademik}
                        </strong>
                      )}
                    </span>
                    <span className="text-slate-300">·</span>
                    <span>
                      Lingkup:{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {scopedItems.length}/{activeCycleItems.length}
                      </strong>{' '}
                      butir
                    </span>
                    <span className="text-slate-300 hidden md:inline">·</span>
                    <span className="hidden md:inline">
                      Auditee: <strong className="text-slate-800">{activeSession.kaprodiAuditee}</strong>
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Right: Access Control + Contextual Export (every menu EXCEPT Beranda) + Print + Reset */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {isOperatorLpm && (
                <button
                  type="button"
                  onClick={() => setIsAccessModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-brand-900 hover:bg-brand-800 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Users className="w-3.5 h-3.5 text-gold-400" />
                  <span>Akses Bagian</span>
                  {pendingUsersCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[10px] font-bold font-mono">
                      {pendingUsersCount}
                    </span>
                  )}
                </button>
              )}

              {activeTab !== 'beranda' && (
                <button
                  type="button"
                  onClick={handleContextualExport}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>{MENU_META[activeTab].exportLabel} (CSV)</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold border border-slate-200 transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <Printer className="w-3.5 h-3.5" />
                Cetak / PDF
              </button>

              {isOperatorLpm && cyclesForInstrument.length > 0 && (
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(true)}
                  title="Reset data instrumen aktif"
                  className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold border border-rose-200 transition cursor-pointer whitespace-nowrap shrink-0"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {!sessionsLoaded || !itemsLoaded || isSeeding ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
              <Download className="w-7 h-7 text-brand-700 mx-auto animate-bounce" />
              <p className="text-sm font-bold text-slate-800">
                Memuat Data Audit Mutu Internal dari Firestore...
              </p>
              <p className="text-xs text-slate-500">
                Menyiapkan 3 instrumen akreditasi STAI Imam Syafi&apos;i Cianjur (IAPT, IA ASH, IA PBA).
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'beranda' && (
                <ExecutiveSummary
                  config={activeConfig}
                  stats={stats}
                  totalCycleItemsCount={activeCycleItems.length}
                  onSelectGroupAndOpenWorksheet={(grpId) => {
                    setGroupFilter(grpId);
                    setStatusFilter('ALL');
                    setActiveTab(isOperatorLpm ? 'instrumen' : 'audit');
                  }}
                  onSelectStatusAndOpenWorksheet={(statusVal) => {
                    setStatusFilter(statusVal);
                    setGroupFilter('ALL');
                    setActiveTab(isOperatorLpm ? 'instrumen' : 'audit');
                  }}
                  onOpenAllWorksheet={() => {
                    setGroupFilter('ALL');
                    setStatusFilter('ALL');
                    setActiveTab(isOperatorLpm ? 'instrumen' : 'audit');
                  }}
                  onOpenCycleSettings={
                    isOperatorLpm ? () => setActiveTab('siklus') : undefined
                  }
                />
              )}

              {isOperatorLpm && activeTab === 'instrumen' && (
                <AuditWorksheet
                  config={activeConfig}
                  items={instrumentBankItems}
                  filteredItems={filteredItems}
                  hasActiveCycle={sessionsForInstrument.length > 0}
                  groupFilter={groupFilter}
                  pjFilter={pjFilter}
                  sasaranFilter={sasaranFilter}
                  statusFilter={statusFilter}
                  searchQuery={searchQuery}
                  onChangeGroupFilter={setGroupFilter}
                  onChangePjFilter={setPjFilter}
                  onChangeSasaranFilter={setSasaranFilter}
                  onChangeStatusFilter={setStatusFilter}
                  onChangeSearchQuery={setSearchQuery}
                  onResetFilters={() => {
                    setGroupFilter('ALL');
                    setPjFilter('ALL');
                    setSasaranFilter('ALL');
                    setStatusFilter('ALL');
                    setSearchQuery('');
                    addToast('Filter bank data instrumen direset.');
                  }}
                  onOpenAddModal={(mode = 'manual') => {
                    setAddModalMode(mode);
                    setIsAddModalOpen(true);
                  }}
                  onUpdateItemField={(id, field, val) => {
                    void handleUpdateItemField(id, field, val);
                  }}
                  onDeleteCustomItem={(item) => {
                    void handleDeleteCustomItem(item);
                  }}
                />
              )}

              {isOperatorLpm && activeTab === 'siklus' && (
                <MetadataAndGuide
                  config={activeConfig}
                  session={activeSession}
                  activeCycleId={activeCycleId}
                  cycles={cyclesForInstrument}
                  cycleItems={activeCycleItems}
                  isSaving={isMutating}
                  canDeleteCycles={isOperatorLpm}
                  onSelectCycle={handleSelectCycle}
                  onOpenNewCycleModal={() => setIsNewCycleModalOpen(true)}
                  onRequestDeleteCycle={(entry) =>
                    setDeleteCycleModalState({ mode: 'SINGLE', entry })
                  }
                  onRequestDeleteAllCycles={() =>
                    setDeleteCycleModalState({ mode: 'ALL' })
                  }
                  onRestoreDefaultCycle={handleRestoreDefaultCycle}
                  onSaveIndicatorScope={handleSaveIndicatorScope}
                  onSaveSession={handleSaveSessionMetadata}
                />
              )}

              {activeTab === 'audit' && (
                <AuditExecutionView
                  config={activeConfig}
                  session={activeSession}
                  hasActiveCycle={sessionsForInstrument.length > 0}
                  items={scopedItems}
                  totalCycleItemsCount={activeCycleItems.length}
                  riskItems={activeCycleRisks}
                  isOperatorLpm={isOperatorLpm}
                  lockedDivision={userDivision}
                  onUpdateItemField={(id, field, val) => {
                    void handleUpdateItemField(id, field, val);
                  }}
                  onApplyAiAuditResult={(id, payload) =>
                    handleApplyAiAuditResult(id, payload)
                  }
                  onToast={addToast}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                />
              )}

              {activeTab === 'manajemen-risiko' && (
                <RiskManagementView
                  config={activeConfig}
                  session={activeSession}
                  riskItems={activeCycleRisks}
                  allRiskItems={allInstrumentDatasets.flatMap(
                    (d) => d.riskItems || []
                  )}
                  auditItems={scopedItems}
                  totalCycleItemsCount={activeCycleItems.length}
                  isOperatorLpm={isOperatorLpm}
                  lockedDivision={userDivision}
                  onOpenAddRiskModal={() => setIsAddRiskModalOpen(true)}
                  onNavigateTab={(tab) => setActiveTab(tab)}
                  onUpdateRiskField={(id, field, val) => {
                    void handleUpdateRiskField(id, field, val);
                  }}
                  onUpdateRiskScale={(id, field, val) => {
                    void handleUpdateRiskScale(id, field, val);
                  }}
                  onDeleteCustomRisk={(item) => {
                    void handleDeleteCustomRisk(item);
                  }}
                />
              )}

              {activeTab === 'rtm' && (
                <RtlRtmView
                  config={activeConfig}
                  items={scopedItems}
                  session={activeSession}
                  isSaving={isMutating}
                  isOperatorLpm={isOperatorLpm}
                  lockedDivision={userDivision}
                  onUpdateRtlField={(id, field, val) => {
                    void handleUpdateItemField(id, field, val);
                  }}
                  onUpdatePersentaseTargetAkhir={(id, val) => {
                    void handleUpdatePersentaseTargetAkhir(id, val);
                  }}
                  onUpdateRtmDecision={(id, pencapaian, keputusan) => {
                    void handleUpdateRtmDecision(id, pencapaian, keputusan);
                  }}
                  onBulkApplyRtmRecommendations={handleBulkApplyRtmRecommendations}
                />
              )}

              {activeTab === 'pengendalian-rtl' && (
                <RtlControlView
                  config={activeConfig}
                  items={scopedItems}
                  isOperatorLpm={isOperatorLpm}
                  lockedDivision={userDivision}
                  onUpdateField={(id, field, val) => {
                    void handleUpdateItemField(id, field, val);
                  }}
                  onUpdatePersentaseTargetAkhir={(id, val) => {
                    void handleUpdatePersentaseTargetAkhir(id, val);
                  }}
                  onUpdateRtmDecision={(id, pencapaian, keputusan) => {
                    void handleUpdateRtmDecision(id, pencapaian, keputusan);
                  }}
                />
              )}

              {activeTab === 'peningkatan-mutu' && (
                <QualityImprovementView
                  config={activeConfig}
                  items={scopedItems}
                  isOperatorLpm={isOperatorLpm}
                  lockedDivision={userDivision}
                  onUpdateField={(id, field, val) => {
                    void handleUpdateItemField(id, field, val);
                  }}
                  onUpdateRtmDecision={(id, pencapaian, keputusan) => {
                    void handleUpdateRtmDecision(id, pencapaian, keputusan);
                  }}
                />
              )}

              {activeTab === 'ekspor-target-akhir' && (
                <TargetAkhirExportView
                  activeConfig={activeConfig}
                  activeDataset={activeDataset}
                  allInstrumentDatasets={allInstrumentDatasets}
                  onNotifyExport={(msg) => addToast(msg, 'success')}
                />
              )}
            </>
          )}
        </main>

        {/* Footer */}
        <footer className="bg-white border-t border-slate-200 py-4 px-4 sm:px-6 lg:px-8 text-xs text-slate-500 mt-auto">
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
            <div>
              &copy; 2026{' '}
              <strong>Lembaga Penjaminan Mutu (LPM) · STAI Imam Syafi&apos;i Cianjur</strong>
            </div>
            <div>
              Ruang Lingkup Terpadu: AMI STAI · AMI Kinerja Prodi ASH · AMI Kinerja Prodi PBA
            </div>
          </div>
        </footer>
      </div>

      {/* Modals & Toasts */}
      {isOperatorLpm && (
        <>
          <AddIndicatorModal
            isOpen={isAddModalOpen}
            initialMode={addModalMode}
            config={activeConfig}
            existingCodes={instrumentBankItems.map((it) => it.code)}
            isBusy={isMutating}
            onClose={() => setIsAddModalOpen(false)}
            onSubmit={handleCreateCustomIndicator}
            onSubmitBulk={handleBulkCreateCustomIndicators}
          />

          <AddRiskModal
            isOpen={isAddRiskModalOpen}
            config={activeConfig}
            existingRiskCodes={activeCycleRisks.map((r) => r.kodeRisiko)}
            auditItems={scopedItems}
            isBusy={isMutating}
            onClose={() => setIsAddRiskModalOpen(false)}
            onSubmit={handleCreateCustomRisk}
          />

          <NewCycleModal
            isOpen={isNewCycleModalOpen}
            config={activeConfig}
            currentSession={activeSession}
            hasExistingCycle={cyclesForInstrument.length > 0}
            totalItemsCount={
              activeCycleItems.length ||
              getDefaultItemsForInstrument(activeInstrument, 'system').length
            }
            currentSelectedCount={scopedItems.length}
            isBusy={isMutating}
            onClose={() => setIsNewCycleModalOpen(false)}
            onSubmit={handleCreateNewCycle}
          />

          <DeleteCycleConfirmModal
            isOpen={deleteCycleModalState !== null}
            mode={deleteCycleModalState?.mode || 'ALL'}
            instrumentLabel={activeConfig.shortLabel}
            cycleLabel={deleteCycleModalState?.entry?.session.tahunAkademik}
            cycleCount={cyclesForInstrument.length}
            itemsCount={
              deleteCycleModalState?.mode === 'SINGLE' && deleteCycleModalState.entry
                ? itemsList.filter(
                    (it) =>
                      it.instrumentId === activeInstrument &&
                      (it.cycleId || DEFAULT_CYCLE_ID) ===
                        deleteCycleModalState.entry!.cycleId
                  ).length
                : itemsList.filter((it) => it.instrumentId === activeInstrument).length
            }
            risksCount={
              deleteCycleModalState?.mode === 'SINGLE' && deleteCycleModalState.entry
                ? riskItemsList.filter(
                    (r) =>
                      r.instrumentId === activeInstrument &&
                      (r.cycleId || DEFAULT_CYCLE_ID) ===
                        deleteCycleModalState.entry!.cycleId
                  ).length
                : riskItemsList.filter((r) => r.instrumentId === activeInstrument).length
            }
            isBusy={isMutating}
            onClose={() => setDeleteCycleModalState(null)}
            onConfirm={(includeAllInstruments) => {
              if (deleteCycleModalState?.mode === 'SINGLE' && deleteCycleModalState.entry) {
                void handleDeleteSingleCycle(deleteCycleModalState.entry);
              } else {
                void handleDeleteAllCycles(includeAllInstruments);
              }
            }}
          />

          <ResetConfirmModal
            isOpen={isResetModalOpen}
            instrumentLabel={`${activeConfig.shortLabel} (${activeSession.tahunAkademik})`}
            isBusy={isMutating}
            onClose={() => setIsResetModalOpen(false)}
            onConfirm={() => {
              void handleResetActiveInstrument();
            }}
          />

          <AccessManagementModal
            isOpen={isAccessModalOpen}
            users={allUsers}
            assignments={unitAssignments}
            nonStandardPjCount={nonStandardPjCount}
            isBusy={isMutating}
            onClose={() => setIsAccessModalOpen(false)}
            onUpdateUserAccess={handleUpdateUserAccess}
            onSaveEmailAssignment={handleSaveEmailAssignment}
            onToggleAssignmentActive={handleToggleAssignmentActive}
            onDeleteAssignment={handleDeleteAssignment}
            onNormalizeAllPj={handleNormalizeAllPj}
          />
        </>
      )}

      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
