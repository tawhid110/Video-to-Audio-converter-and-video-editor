import React from 'react';
import {Check, Copy, Trash2} from 'lucide-react';
import {EmptyState} from '../../../shared/components/EmptyState';
import {FileDropzone} from '../../../shared/components/FileDropzone';
import {formatBytes} from '../../../shared/utils/formatters';
import {useMediaInspector} from '../hooks/useMediaInspector';

export const MediaInspectorView: React.FC = () => {
  const {
    report,
    isInspecting,
    copiedJson,
    errorMessage,
    inspectFiles,
    loadSampleInspection,
    copyReportJson,
    clearReport,
  } = useMediaInspector();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
          Media Inspector
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Read container magic bytes, resolution, sample rates, bitrates, and SHA-256 checksums locally.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          {errorMessage}
        </div>
      )}

      <FileDropzone
        accept="*/*"
        multiple={false}
        title="Drop any media file to inspect technical headers"
        description="Images, Audio, Video, or raw binary assets · Verified locally via Web Crypto SHA-256"
        onFilesSelected={inspectFiles}
        sampleActionLabel={report ? 'Inspect Sample Frame' : undefined}
        onLoadSample={report ? loadSampleInspection : undefined}
        sampleBusy={isInspecting}
      />

      {report ? (
        <div className="rounded-2xl border border-blue-200/80 bg-white overflow-hidden dark:border-blue-400/12 dark:bg-[#15223b]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4 dark:border-slate-800">
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {report.filename}
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {report.detectedContainer}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={copyReportJson}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 whitespace-nowrap"
              >
                {copiedJson ? <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> : <Copy className="h-3.5 w-3.5" aria-hidden="true" />}
                {copiedJson ? 'Copied JSON' : 'Copy JSON'}
              </button>
              <button
                type="button"
                onClick={clearReport}
                aria-label="Clear inspection report"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 divide-y divide-slate-200 lg:grid-cols-[minmax(0,1fr)_320px] lg:divide-x lg:divide-y-0 dark:divide-slate-800">
            <dl className="divide-y divide-slate-200 dark:divide-slate-800" data-testid="inspector-spec-table">
              {[
                {label: 'File Size', value: `${formatBytes(report.sizeBytes)} (${report.sizeBytes.toLocaleString()} bytes)`},
                {label: 'Declared MIME', value: report.declaredMime},
                {label: 'Detected Container', value: report.detectedContainer},
                ...report.specs,
                {label: 'Last Modified', value: report.lastModifiedIso},
                {label: 'Header Bytes (Hex)', value: report.hexSignature},
                {label: 'SHA-256 Digest', value: report.sha256},
              ].map((row) => (
                <div key={row.label} className="grid grid-cols-1 gap-1 px-6 py-3 sm:grid-cols-[180px_minmax(0,1fr)]">
                  <dt className="text-xs font-medium text-slate-500 dark:text-slate-400">{row.label}</dt>
                  <dd className="tabular-metric break-all text-xs text-slate-900 dark:text-slate-100">{row.value}</dd>
                </div>
              ))}
            </dl>

            <div className="p-6 flex flex-col items-center justify-center bg-slate-50/50 dark:bg-slate-950/30">
              {report.category === 'image' && report.previewUrl && (
                <img
                  src={report.previewUrl}
                  alt={`Inspected preview of ${report.filename}`}
                  referrerPolicy="no-referrer"
                  className="max-h-60 w-full rounded-lg border border-slate-200 object-contain dark:border-slate-800"
                />
              )}
              {report.category === 'audio' && report.previewUrl && (
                <audio controls src={report.previewUrl} className="w-full" />
              )}
              {report.category === 'video' && report.previewUrl && (
                <video controls src={report.previewUrl} className="max-h-60 w-full rounded-lg bg-slate-950" />
              )}
              {report.category === 'other' && (
                <p className="text-xs text-slate-500 dark:text-slate-400">Binary asset · No visual preview</p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <EmptyState
          title="No file inspected yet"
          description="Drop any image, audio, or video file to read its container signature, media streams, and cryptographic SHA-256 checksum."
          actionLabel="Inspect Sample Frame"
          onAction={loadSampleInspection}
          actionBusy={isInspecting}
        />
      )}
    </div>
  );
};
