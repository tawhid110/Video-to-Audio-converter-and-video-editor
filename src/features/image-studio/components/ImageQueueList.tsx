import React from 'react';
import {Download, Trash2} from 'lucide-react';
import {formatBytes, formatSavingsDelta} from '../../../shared/utils/formatters';
import type {ImageQueueItem} from '../types';

interface ImageQueueListProps {
  items: readonly ImageQueueItem[];
  onDownload: (item: ImageQueueItem) => void;
  onRemove: (id: string) => void;
  onClearAll: () => void;
}

export const ImageQueueList: React.FC<ImageQueueListProps> = ({
  items,
  onDownload,
  onRemove,
  onClearAll,
}) => {
  return (
    <div className="rounded-2xl border border-blue-200/80 bg-white overflow-hidden dark:border-blue-400/12 dark:bg-[#15223b]">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
        <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
          Batch Queue · <span className="tabular-metric font-semibold text-slate-900 dark:text-slate-100">{items.length}</span>{' '}
          {items.length === 1 ? 'image' : 'images'}
        </span>
        <button
          type="button"
          onClick={onClearAll}
          className="text-xs font-medium text-slate-500 transition-colors hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 whitespace-nowrap"
        >
          Clear Queue
        </button>
      </div>

      <ul className="divide-y divide-slate-200 dark:divide-slate-800" data-testid="image-queue-list">
        {items.map((item) => {
          const delta =
            item.status === 'done' && item.outputBlob
              ? formatSavingsDelta(item.file.size, item.outputBlob.size)
              : null;

          return (
            <li key={item.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/70 dark:hover:bg-slate-900/40">
              <img
                src={item.outputUrl || item.previewUrl}
                alt={`Preview of ${item.file.name}`}
                referrerPolicy="no-referrer"
                className="h-12 w-12 shrink-0 rounded-lg border border-slate-200 object-cover bg-slate-100 dark:border-slate-700 dark:bg-slate-800"
              />

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                  {item.outputFilename || item.file.name}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                  <span className="tabular-metric">
                    {item.outputWidth && item.outputHeight
                      ? `${item.outputWidth}×${item.outputHeight}`
                      : `${item.originalWidth}×${item.originalHeight}`}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-metric">{formatBytes(item.file.size)}</span>
                  {item.status === 'done' && item.outputBlob && delta && (
                    <>
                      <span aria-hidden="true">→</span>
                      <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">
                        {formatBytes(item.outputBlob.size)}
                      </span>
                      <span
                        className={`tabular-metric font-medium ${
                          delta.reduced ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        ({delta.label})
                      </span>
                    </>
                  )}
                  {item.status === 'processing' && <span className="text-blue-600 dark:text-blue-400">Encoding...</span>}
                  {item.status === 'error' && (
                    <span className="text-red-600 dark:text-red-400">{item.errorMessage || 'Conversion failed'}</span>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                {item.status === 'done' && item.outputBlob && (
                  <button
                    type="button"
                    onClick={() => onDownload(item)}
                    aria-label={`Download ${item.outputFilename || item.file.name}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden="true" />
                    Save
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onRemove(item.id)}
                  aria-label={`Remove ${item.file.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800 dark:hover:text-red-400"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
