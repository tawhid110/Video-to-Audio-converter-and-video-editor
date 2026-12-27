import React, {useEffect} from 'react';
import {EmptyState} from '../../../shared/components/EmptyState';
import {FileDropzone} from '../../../shared/components/FileDropzone';
import {LargeFileWarning} from '../../../shared/components/LargeFileWarning';
import {ProcessingActions} from '../../../shared/components/ProcessingActions';
import {formatBytes, formatSavingsDelta} from '../../../shared/utils/formatters';
import {useImageStudio} from '../hooks/useImageStudio';
import type {ImageOutputFormat, ResizeMode} from '../types';
import {ImageControls} from './ImageControls';
import {ImageQueueList} from './ImageQueueList';

export interface ImageStudioPreset {
  format?: ImageOutputFormat;
  resizeMode?: ResizeMode;
  token?: number;
}

interface ImageStudioViewProps {
  preset?: ImageStudioPreset;
}

export const ImageStudioView: React.FC<ImageStudioViewProps> = ({preset}) => {
  const {
    items,
    options,
    setOptions,
    summary,
    isProcessing,
    isGeneratingSamples,
    errorMessage,
    addFiles,
    loadSamplePack,
    removeItem,
    clearAll,
    convertAll,
    downloadSingle,
    downloadZip,
  } = useImageStudio();

  useEffect(() => {
    if (!preset) return;
    setOptions((prev) => ({
      ...prev,
      format: preset.format ?? prev.format,
      resizeMode: preset.resizeMode ?? prev.resizeMode,
    }));
  }, [preset?.format, preset?.resizeMode, preset?.token, setOptions]);

  const totalSavings =
    summary.doneCount > 0 && summary.totalOutputBytes > 0
      ? formatSavingsDelta(summary.totalOriginalBytes, summary.totalOutputBytes)
      : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
            Batch Image Studio
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Convert, compress, resize, and rotate images locally using browser Canvas encoding.
          </p>
        </div>

        {summary.totalCount > 0 && (
          <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
            <span className="tabular-metric">Source: {formatBytes(summary.totalOriginalBytes)}</span>
            {totalSavings && (
              <>
                <span aria-hidden="true">·</span>
                <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">
                  Output: {formatBytes(summary.totalOutputBytes)} ({totalSavings.label})
                </span>
              </>
            )}
          </div>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            {items.some((item) => item.status === 'error') && (
              <ProcessingActions isProcessing={isProcessing} onRetry={convertAll} />
            )}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-5">
          <FileDropzone
            accept="image/png,image/jpeg,image/webp,image/gif,image/avif,image/bmp"
            multiple
            title="Drop images to batch convert"
            description="Supports PNG, JPEG, WebP, AVIF, and GIF · 100% private in-browser Canvas"
            onFilesSelected={addFiles}
            sampleActionLabel={items.length > 0 ? 'Add Sample Pack' : undefined}
            onLoadSample={items.length > 0 ? loadSamplePack : undefined}
            sampleBusy={isGeneratingSamples}
          />
          {items.length > 0 && (
            <LargeFileWarning files={items.map((item) => item.file)} kind="image" />
          )}

          {items.length > 0 ? (
            <ImageQueueList
              items={items}
              onDownload={downloadSingle}
              onRemove={removeItem}
              onClearAll={clearAll}
            />
          ) : (
            <EmptyState
              title="No images queued yet"
              description="Drop local PNG, JPEG, or WebP files above, or load 3 generated high-resolution sample frames to test batch compression and ZIP export."
              actionLabel="Load Sample Images"
              onAction={loadSamplePack}
              actionBusy={isGeneratingSamples}
            />
          )}
        </div>

        <ImageControls
          options={options}
          onChange={setOptions}
          totalCount={summary.totalCount}
          doneCount={summary.doneCount}
          isProcessing={isProcessing}
          onConvertAll={convertAll}
          onDownloadZip={downloadZip}
        />
        {isProcessing && <ProcessingActions isProcessing={isProcessing} />}
      </div>
    </div>
  );
};
