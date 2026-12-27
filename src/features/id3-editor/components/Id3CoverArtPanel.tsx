import React, {useId} from 'react';
import {ImagePlus, X} from 'lucide-react';
import {formatBytes} from '../../../shared/utils/formatters';
import type {CoverArtAsset} from '../types';

interface Id3CoverArtPanelProps {
  coverArt: CoverArtAsset | null;
  onSelectImage: (file: File) => void;
  onClearImage: () => void;
}

export const Id3CoverArtPanel: React.FC<Id3CoverArtPanelProps> = ({
  coverArt,
  onSelectImage,
  onClearImage,
}) => {
  const inputId = useId();

  return (
    <aside className="rounded-2xl border border-blue-200/80 bg-white p-5 space-y-4 dark:border-blue-400/12 dark:bg-[#15223b]">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Album Cover Art</h2>
        {coverArt && (
          <button
            type="button"
            onClick={onClearImage}
            aria-label="Remove cover art"
            className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600 dark:text-slate-400"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
            Remove
          </button>
        )}
      </div>

      <div className="aspect-square w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center dark:border-slate-800 dark:bg-slate-900">
        {coverArt ? (
          <img
            src={coverArt.previewUrl}
            alt="Embedded album cover artwork"
            referrerPolicy="no-referrer"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="px-6 text-center">
            <ImagePlus className="mx-auto h-7 w-7 text-slate-400" aria-hidden="true" />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              No front cover attached
            </p>
          </div>
        )}
      </div>

      {coverArt && (
        <p className="tabular-metric truncate text-xs text-slate-500 dark:text-slate-400">
          {coverArt.filename} · {formatBytes(coverArt.bytes.byteLength)}
        </p>
      )}

      <div>
        <input
          id={inputId}
          type="file"
          accept="image/jpeg,image/png"
          className="sr-only"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) onSelectImage(file);
            event.target.value = '';
          }}
        />
        <label
          htmlFor={inputId}
          className="flex w-full cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          {coverArt ? 'Replace Cover Image' : 'Attach Cover Image'}
        </label>
      </div>
    </aside>
  );
};
