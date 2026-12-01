import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ExternalLink,
  FileCheck2,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  EVIDENCE_ACCEPT_ATTR,
  deleteUploadedEvidence,
  extractEvidenceFileName,
  isUploadedEvidenceUrl,
  uploadEvidenceFile,
} from '../lib/evidenceUpload';

interface EvidenceFileUploaderProps {
  value: string;
  ariaLabel: string;
  instrumentId: string;
  cycleId: string;
  itemCode: string;
  disabled?: boolean;
  onCommit: (nextValue: string) => void;
  onFileUploaded?: (result: { url: string; file: File }) => void;
}

export const EvidenceFileUploader: React.FC<EvidenceFileUploaderProps> = ({
  value,
  ariaLabel,
  instrumentId,
  cycleId,
  itemCode,
  disabled = false,
  onCommit,
  onFileUploaded,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadingFileName, setUploadingFileName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const trimmed = value.trim();
  const hasFile = isUploadedEvidenceUrl(trimmed);
  const displayFileName = hasFile ? extractEvidenceFileName(trimmed) : '';

  const handleSelectedFile = async (file: File | undefined) => {
    if (!file || disabled || isUploading) return;
    setErrorMessage(null);
    setConfirmDelete(false);
    setIsUploading(true);
    setProgress(0);
    setUploadingFileName(file.name);

    const previousUrl = trimmed;

    try {
      const uploadedUrl = await uploadEvidenceFile({
        file,
        instrumentId,
        cycleId,
        itemCode,
        onProgress: (pct) => setProgress(pct),
      });

      onCommit(uploadedUrl);
      onFileUploaded?.({ url: uploadedUrl, file });

      if (previousUrl && previousUrl !== uploadedUrl) {
        void deleteUploadedEvidence(previousUrl);
      }
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal mengunggah berkas eviden.'
      );
    } finally {
      setIsUploading(false);
      setUploadingFileName('');
      setProgress(0);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleDelete = () => {
    if (disabled || isUploading) return;
    if (!confirmDelete) {
      setConfirmDelete(true);
      return;
    }
    const previousUrl = trimmed;
    setConfirmDelete(false);
    setErrorMessage(null);
    onCommit('');
    if (previousUrl) {
      void deleteUploadedEvidence(previousUrl);
    }
  };

  return (
    <div
      className="space-y-1.5"
      onDragOver={(e) => {
        if (!disabled && !isUploading) {
          e.preventDefault();
          setIsDragOver(true);
        }
      }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (!disabled && !isUploading) {
          const droppedFile = e.dataTransfer.files?.[0];
          void handleSelectedFile(droppedFile);
        }
      }}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept={EVIDENCE_ACCEPT_ATTR}
        aria-label={ariaLabel}
        disabled={disabled || isUploading}
        onChange={(e) => {
          const file = e.target.files?.[0];
          void handleSelectedFile(file);
        }}
        className="sr-only"
      />

      {isUploading ? (
        <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-2.5 space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-brand-900">
            <span className="inline-flex items-center gap-1.5 truncate">
              <Loader2 className="w-3.5 h-3.5 animate-spin text-brand-700 shrink-0" />
              <span className="truncate">{uploadingFileName}</span>
            </span>
            <span className="font-mono tabular-nums shrink-0">{progress}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-brand-100 overflow-hidden">
            <div
              className="h-full bg-brand-700 transition-all duration-150"
              style={{ width: `${Math.max(8, progress)}%` }}
            />
          </div>
        </div>
      ) : hasFile ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-2 space-y-2">
          <div className="flex items-start gap-1.5">
            <FileCheck2 className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
            <span
              title={displayFileName}
              className="text-[11px] font-semibold text-emerald-950 break-all line-clamp-2 leading-snug"
            >
              {displayFileName || 'Berkas Eviden Terunggah'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 no-print">
            <a
              href={trimmed}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-emerald-300 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 transition"
            >
              <ExternalLink className="w-3 h-3 shrink-0" />
              Buka Berkas
            </a>

            {!disabled && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setConfirmDelete(false);
                    fileInputRef.current?.click();
                  }}
                  className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white border border-slate-300 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 transition cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3 shrink-0" />
                  Ganti
                </button>

                <button
                  type="button"
                  onClick={handleDelete}
                  onBlur={() => setConfirmDelete(false)}
                  className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] font-semibold transition cursor-pointer ${
                    confirmDelete
                      ? 'bg-rose-600 border-rose-600 text-white hover:bg-rose-700'
                      : 'bg-white border-rose-200 text-rose-700 hover:bg-rose-50'
                  }`}
                >
                  <Trash2 className="w-3 h-3 shrink-0" />
                  {confirmDelete ? 'Yakin?' : 'Hapus'}
                </button>
              </>
            )}
          </div>
        </div>
      ) : (
        <button
          type="button"
          disabled={disabled}
          onClick={() => fileInputRef.current?.click()}
          className={`w-full rounded-xl border-2 border-dashed px-3 py-2.5 text-left transition flex items-center gap-2 ${
            disabled
              ? 'border-slate-200 bg-slate-100 text-slate-400 cursor-not-allowed'
              : isDragOver
                ? 'border-brand-700 bg-brand-50 text-brand-900 cursor-pointer'
                : 'border-slate-300 bg-slate-50/70 hover:border-brand-700 hover:bg-brand-50/40 text-slate-700 cursor-pointer'
          }`}
        >
          <div className="w-7 h-7 rounded-lg bg-white border border-slate-200 flex items-center justify-center shrink-0 text-brand-800">
            <Upload className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="text-[11px] font-bold text-slate-800 leading-tight">
              Upload Berkas Eviden
            </div>
            <div className="text-[10px] text-slate-500 leading-tight mt-0.5">
              PDF, Word, Excel, Foto, ZIP · Maks 15 MB
            </div>
          </div>
        </button>
      )}

      {errorMessage && (
        <div className="flex items-start gap-1 text-[10px] font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-2 py-1">
          <AlertCircle className="w-3 h-3 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
