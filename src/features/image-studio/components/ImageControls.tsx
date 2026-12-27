import React from 'react';
import {Archive, Play, RotateCw} from 'lucide-react';
import type {
  ImageConvertOptions,
  ImageOutputFormat,
  ResizeMode,
  RotationDegrees,
} from '../types';

interface ImageControlsProps {
  options: ImageConvertOptions;
  onChange: (next: ImageConvertOptions) => void;
  totalCount: number;
  doneCount: number;
  isProcessing: boolean;
  onConvertAll: () => void;
  onDownloadZip: () => void;
}

const FORMATS: {value: ImageOutputFormat; label: string}[] = [
  {value: 'webp', label: 'WebP'},
  {value: 'jpeg', label: 'JPEG'},
  {value: 'png', label: 'PNG'},
];

const RESIZE_MODES: {value: ResizeMode; label: string}[] = [
  {value: 'original', label: 'Original'},
  {value: 'max-width', label: 'Max Width'},
  {value: 'exact', label: 'Exact'},
];

const ROTATIONS: RotationDegrees[] = [0, 90, 180, 270];

export const ImageControls: React.FC<ImageControlsProps> = ({
  options,
  onChange,
  totalCount,
  doneCount,
  isProcessing,
  onConvertAll,
  onDownloadZip,
}) => {
  return (
    <aside className="rounded-2xl border border-blue-200/80 bg-white p-5 dark:border-blue-400/12 dark:bg-[#15223b]">
      <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Export Settings</h2>
      <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
        Applied to every image in the batch. EXIF metadata is stripped automatically on encode.
      </p>

      <div className="mt-5 space-y-5">
        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Output Format</span>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {FORMATS.map((fmt) => {
              const active = options.format === fmt.value;
              return (
                <button
                  key={fmt.value}
                  type="button"
                  onClick={() => onChange({...options, format: fmt.value})}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {fmt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between">
            <label htmlFor="image-quality-slider" className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Quality
            </label>
            <span className="tabular-metric text-xs font-medium text-slate-900 dark:text-slate-100">
              {options.format === 'png' ? 'Lossless' : `${options.quality}%`}
            </span>
          </div>
          <input
            id="image-quality-slider"
            type="range"
            min={10}
            max={100}
            step={1}
            disabled={options.format === 'png'}
            value={options.quality}
            onChange={(event) => onChange({...options, quality: Number(event.target.value)})}
            className="mt-2 w-full accent-blue-600 disabled:opacity-40"
          />
        </div>

        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Dimensions</span>
          <div className="mt-2 grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {RESIZE_MODES.map((mode) => {
              const active = options.resizeMode === mode.value;
              return (
                <button
                  key={mode.value}
                  type="button"
                  onClick={() => onChange({...options, resizeMode: mode.value})}
                  className={`rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {mode.label}
                </button>
              );
            })}
          </div>

          {options.resizeMode !== 'original' && (
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="img-target-w" className="block text-xs text-slate-500 dark:text-slate-400">
                  Width (px)
                </label>
                <input
                  id="img-target-w"
                  type="number"
                  min={16}
                  max={8192}
                  value={options.targetWidth}
                  onChange={(event) => onChange({...options, targetWidth: Number(event.target.value)})}
                  className="tabular-metric mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                />
              </div>
              {options.resizeMode === 'exact' && (
                <div>
                  <label htmlFor="img-target-h" className="block text-xs text-slate-500 dark:text-slate-400">
                    Height (px)
                  </label>
                  <input
                    id="img-target-h"
                    type="number"
                    min={16}
                    max={8192}
                    value={options.targetHeight}
                    onChange={(event) => onChange({...options, targetHeight: Number(event.target.value)})}
                    className="tabular-metric mt-1 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div>
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Rotation</span>
            <RotateCw className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </div>
          <div className="mt-2 grid grid-cols-4 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {ROTATIONS.map((deg) => {
              const active = options.rotation === deg;
              return (
                <button
                  key={deg}
                  type="button"
                  onClick={() => onChange({...options, rotation: deg})}
                  className={`tabular-metric rounded-md px-2 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                  }`}
                >
                  {deg}°
                </button>
              );
            })}
          </div>
        </div>

        <div className="border-t border-slate-200 pt-4 space-y-2.5 dark:border-slate-800">
          <button
            type="button"
            disabled={totalCount === 0 || isProcessing}
            onClick={onConvertAll}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            {isProcessing ? 'Converting Batch...' : `Convert All (${totalCount})`}
          </button>

          <button
            type="button"
            disabled={doneCount === 0 || isProcessing}
            onClick={onDownloadZip}
            className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-medium text-slate-800 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
            Download ZIP ({doneCount})
          </button>
        </div>
      </div>
    </aside>
  );
};
