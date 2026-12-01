import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage } from './firebase';

export const MAX_EVIDENCE_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

export const EVIDENCE_ACCEPT_ATTR =
  '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.zip,.rar,.txt,.csv';

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.doc',
  '.docx',
  '.xls',
  '.xlsx',
  '.ppt',
  '.pptx',
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.zip',
  '.rar',
  '.txt',
  '.csv',
]);

export function isUploadedEvidenceUrl(value: string): boolean {
  const trimmed = value.trim();
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/api/evidence/')
  );
}

export function resolveCsvEvidenceUrl(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '';
  if (
    trimmed.startsWith('/api/evidence/') &&
    typeof window !== 'undefined' &&
    window.location?.origin
  ) {
    return `${window.location.origin}${trimmed}`;
  }
  return trimmed;
}

export function extractEvidenceFileName(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('/api/evidence/')) {
    const rawName = trimmed.slice('/api/evidence/'.length).split('?')[0];
    let decoded = rawName;
    try {
      decoded = decodeURIComponent(rawName);
    } catch {
      decoded = rawName;
    }
    const doubleUnderscoreIdx = decoded.indexOf('__');
    if (doubleUnderscoreIdx >= 0) {
      return decoded.slice(doubleUnderscoreIdx + 2);
    }
    return decoded.replace(/^\d+_/, '');
  }

  try {
    const parsed = new URL(trimmed);
    const oIdx = parsed.pathname.indexOf('/o/');
    if (oIdx >= 0) {
      const encodedObjPath = parsed.pathname.slice(oIdx + 3);
      const decodedObjPath = decodeURIComponent(encodedObjPath);
      const lastSeg = decodedObjPath.split('/').pop() || decodedObjPath;
      return lastSeg.replace(/^\d+_/, '');
    }
    const lastSeg = decodeURIComponent(
      parsed.pathname.split('/').filter(Boolean).pop() || ''
    );
    if (lastSeg) {
      return lastSeg.replace(/^\d+_/, '');
    }
    return parsed.hostname;
  } catch {
    return 'Berkas Eviden';
  }
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function validateEvidenceFile(file: File): string | null {
  if (!file || file.size === 0) {
    return 'Berkas kosong atau tidak dapat dibaca.';
  }
  if (file.size > MAX_EVIDENCE_FILE_SIZE_BYTES) {
    return 'Ukuran berkas melebihi batas maksimal 15 MB.';
  }
  const dotIdx = file.name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';
  if (!ext || !ALLOWED_EXTENSIONS.has(ext)) {
    return 'Format berkas tidak didukung. Gunakan PDF, Word, Excel, PPT, gambar (JPG/PNG), atau ZIP.';
  }
  return null;
}

function sanitizePathSegment(raw: string, maxLen: number): string {
  return raw
    .replace(/[^a-zA-Z0-9._-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, maxLen);
}

function uploadViaFirebaseStorage(params: {
  file: File;
  instrumentId: string;
  cycleId: string;
  itemCode: string;
  onProgress?: (pct: number) => void;
}): Promise<string> {
  const { file, instrumentId, cycleId, itemCode, onProgress } = params;
  const safeCode = sanitizePathSegment(itemCode, 24) || 'ITEM';
  const dotIdx = file.name.lastIndexOf('.');
  const ext = dotIdx >= 0 ? file.name.slice(dotIdx).toLowerCase() : '';
  const base = dotIdx >= 0 ? file.name.slice(0, dotIdx) : file.name;
  const safeName = `${sanitizePathSegment(base, 60) || 'eviden'}${ext}`;
  const storagePath = `evidence/STAIIS/${instrumentId}/${cycleId || 'BANK_DATA'}/${safeCode}/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, storagePath);

  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, file, {
      contentType: file.type || 'application/octet-stream',
    });

    task.on(
      'state_changed',
      (snapshot) => {
        if (snapshot.totalBytes > 0) {
          const pct = Math.round(
            (snapshot.bytesTransferred / snapshot.totalBytes) * 100
          );
          onProgress?.(Math.min(99, pct));
        }
      },
      (err) => {
        reject(err);
      },
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          if (url.length > 1000) {
            reject(new Error('URL Firebase Storage melebihi batas panjang.'));
            return;
          }
          onProgress?.(100);
          resolve(url);
        } catch (err) {
          reject(err);
        }
      }
    );
  });
}

function uploadViaExpressServer(params: {
  file: File;
  instrumentId: string;
  cycleId: string;
  itemCode: string;
  onProgress?: (pct: number) => void;
}): Promise<string> {
  const { file, instrumentId, cycleId, itemCode, onProgress } = params;
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/evidence/upload');
    xhr.setRequestHeader('Content-Type', file.type || 'application/octet-stream');
    xhr.setRequestHeader('X-File-Name', encodeURIComponent(file.name));
    xhr.setRequestHeader('X-Item-Code', encodeURIComponent(itemCode));
    xhr.setRequestHeader('X-Instrument-Id', encodeURIComponent(instrumentId));
    xhr.setRequestHeader('X-Cycle-Id', encodeURIComponent(cycleId || 'BANK_DATA'));

    xhr.upload.onprogress = (ev) => {
      if (ev.lengthComputable && ev.total > 0) {
        const pct = Math.round((ev.loaded / ev.total) * 100);
        onProgress?.(Math.min(99, pct));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as {
          success?: boolean;
          url?: string;
          message?: string;
        };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.success && parsed.url) {
          onProgress?.(100);
          resolve(parsed.url);
        } else {
          reject(
            new Error(parsed.message || `Gagal mengunggah berkas (HTTP ${xhr.status}).`)
          );
        }
      } catch {
        reject(new Error(`Gagal membaca respons unggahan (HTTP ${xhr.status}).`));
      }
    };

    xhr.onerror = () => {
      reject(new Error('Koneksi terputus saat mengunggah berkas ke server.'));
    };

    xhr.send(file);
  });
}

export async function uploadEvidenceFile(params: {
  file: File;
  instrumentId: string;
  cycleId: string;
  itemCode: string;
  onProgress?: (pct: number) => void;
}): Promise<string> {
  const validationError = validateEvidenceFile(params.file);
  if (validationError) {
    throw new Error(validationError);
  }

  try {
    return await uploadViaFirebaseStorage(params);
  } catch {
    // Fallback ke penyimpanan server Express apabila Firebase Storage rules/bucket belum aktif
    params.onProgress?.(0);
    return await uploadViaExpressServer(params);
  }
}

export async function deleteUploadedEvidence(url: string): Promise<void> {
  const trimmed = url.trim();
  if (!trimmed) return;

  try {
    if (trimmed.startsWith('/api/evidence/')) {
      await fetch(trimmed, { method: 'DELETE' });
      return;
    }
    if (trimmed.includes('firebasestorage.googleapis.com')) {
      const storageRef = ref(storage, trimmed);
      await deleteObject(storageRef);
    }
  } catch {
    // Abaikan error pembersihan file lama (best-effort)
  }
}

export interface AuditEvidenceAnalysisResult {
  realisasi: string;
  status:
    | 'Tidak mencapai target'
    | 'mencapai target terakreditasi'
    | 'mencapai target unggul'
    | 'melampaui target unggul';
  alasanStatus: string;
  catatanRtlRekomendasi: string;
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error('Gagal membaca berkas untuk analisis AI.'));
    reader.readAsDataURL(file);
  });
}

export async function analyzeAuditEvidence(params: {
  file?: File;
  evidenceUrl?: string;
  fileName?: string;
  indicator: {
    code: string;
    groupName: string;
    indikatorJudul: string;
    aspek: string;
    sumberData: string;
    targetTerakreditasi: string;
    targetUnggul: string;
    targetSiklus?: string;
    tahunAkademik: string;
    unitName: string;
  };
}): Promise<AuditEvidenceAnalysisResult> {
  let fileBase64: string | undefined;
  let mimeType: string | undefined;
  let fileName = params.fileName;

  if (params.file) {
    fileBase64 = await fileToBase64(params.file);
    mimeType = params.file.type || undefined;
    fileName = params.file.name;
  } else if (params.evidenceUrl && !fileName) {
    fileName = extractEvidenceFileName(params.evidenceUrl);
  }

  const res = await fetch('/api/audit/analyze-evidence', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      evidenceUrl: params.evidenceUrl,
      fileBase64,
      fileName,
      mimeType,
      indicator: params.indicator,
    }),
  });

  const payload = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
    realisasi?: string;
    status?: AuditEvidenceAnalysisResult['status'];
    alasanStatus?: string;
    catatanRtlRekomendasi?: string;
  };

  if (!res.ok || !payload.success || !payload.realisasi || !payload.status) {
    throw new Error(
      payload.message || `Analisis AI gagal dijalankan (HTTP ${res.status}).`
    );
  }

  return {
    realisasi: payload.realisasi,
    status: payload.status,
    alasanStatus: payload.alasanStatus || '',
    catatanRtlRekomendasi: payload.catatanRtlRekomendasi || '',
  };
}
