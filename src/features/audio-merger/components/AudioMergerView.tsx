import React from 'react';
import {ArrowDown, ArrowUp, Download, Layers, Trash2} from 'lucide-react';
import {EmptyState} from '../../../shared/components/EmptyState';
import {FileDropzone} from '../../../shared/components/FileDropzone';
import {ProgressBar} from '../../../shared/components/ProgressBar';
import {LargeFileWarning} from '../../../shared/components/LargeFileWarning';
import {ProcessingActions} from '../../../shared/components/ProcessingActions';
import {formatBytes, formatDuration} from '../../../shared/utils/formatters';
import {useAudioMerger} from '../hooks/useAudioMerger';
import type {AudioMergeFormat} from '../types';

export const AudioMergerView: React.FC = () => {
  const {
    tracks,
    options,
    setOptions,
    result,
    totalDuration,
    isProcessing,
    progress,
    statusMessage,
    errorMessage,
    addFiles,
    loadSampleTracks,
    moveTrack,
    removeTrack,
    clearTracks,
    mergeAll,
    downloadMerged,
  } = useAudioMerger();

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
            Audio Merger
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Join multiple audio clips sequentially with optional silence gaps and export lossless WAV or MP3.
          </p>
        </div>
        {tracks.length > 0 && (
          <p className="tabular-metric text-xs font-medium text-slate-500 dark:text-sky-300">
            {tracks.length} tracks · Combined {formatDuration(totalDuration)}
          </p>
        )}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            {tracks.length >= 2 && <ProcessingActions isProcessing={isProcessing} onRetry={mergeAll} />}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
        <div className="space-y-5">
          <FileDropzone
            accept="audio/*"
            multiple
            title="Drop 2 or more audio files to merge"
            description="Tracks play sequentially in order · WAV stitches natively offline via Web Audio"
            onFilesSelected={addFiles}
            sampleActionLabel={tracks.length > 0 ? 'Add 2 Sample Tracks' : undefined}
            onLoadSample={tracks.length > 0 ? loadSampleTracks : undefined}
          />
          {tracks.length > 0 && (
            <LargeFileWarning files={tracks.map((track) => track.file)} kind="audio" />
          )}

          {tracks.length > 0 ? (
            <div className="rounded-2xl border border-blue-200/80 bg-white overflow-hidden dark:border-blue-400/12 dark:bg-[#15223b]">
              <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-blue-400/12">
                <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                  Sequence Order · <span className="tabular-metric font-semibold text-slate-900 dark:text-white">{tracks.length}</span> tracks
                </span>
                <button
                  type="button"
                  onClick={clearTracks}
                  className="text-xs font-medium text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400"
                >
                  Clear All
                </button>
              </div>

              <ul className="divide-y divide-slate-200 dark:divide-blue-400/10" data-testid="audio-merge-list">
                {tracks.map((track, idx) => (
                  <li key={track.id} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="tabular-metric w-6 text-xs font-semibold text-blue-600 dark:text-sky-400">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-slate-900 dark:text-slate-100">
                        {track.file.name}
                      </p>
                      <p className="tabular-metric mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatDuration(track.duration)} · {track.sampleRate} Hz · {formatBytes(track.file.size)}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveTrack(idx, -1)}
                        aria-label={`Move ${track.file.name} up`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === tracks.length - 1}
                        onClick={() => moveTrack(idx, 1)}
                        aria-label={`Move ${track.file.name} down`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 disabled:opacity-30 dark:text-slate-300 dark:hover:bg-slate-800"
                      >
                        <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrack(track.id)}
                        aria-label={`Remove ${track.file.name}`}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              {isProcessing && (
                <div className="border-t border-slate-200 px-5 py-4 dark:border-blue-400/12">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="min-w-[220px] flex-1">
                      <ProgressBar value={progress} label={statusMessage || 'Merging tracks...'} />
                    </div>
                    <ProcessingActions isProcessing={isProcessing} />
                  </div>
                </div>
              )}

              {result && !isProcessing && (
                <div
                  data-testid="audio-merge-result"
                  className="border-t border-slate-200 px-5 py-4 space-y-3 dark:border-blue-400/12"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Export Ready · {result.filename}
                      </p>
                      <p className="tabular-metric mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatBytes(result.size)} · {formatDuration(result.durationSec)} · {result.format.toUpperCase()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={downloadMerged}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download Merged {result.format.toUpperCase()}
                    </button>
                  </div>
                  <audio controls src={result.url} className="w-full h-10" />
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="No audio tracks queued"
              description="Drop 2 or more audio clips above, or generate 2 real harmonic sample tracks to test seamless sequential audio merging."
              actionLabel="Generate 2 Sample Tracks"
              onAction={loadSampleTracks}
            />
          )}
        </div>

        <aside className="rounded-2xl border border-blue-200/80 bg-white p-5 space-y-5 dark:border-blue-400/12 dark:bg-[#15223b]">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Merge Settings</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Reorder tracks with arrows, add optional silence between clips, and export as WAV or MP3.
            </p>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Output Format</span>
            <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {(['wav', 'mp3'] as AudioMergeFormat[]).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setOptions({...options, format: fmt})}
                  className={`rounded-md py-1.5 text-xs font-medium uppercase transition-colors ${
                    options.format === fmt
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="merge-gap" className="font-medium text-slate-700 dark:text-slate-300">
                Gap Between Tracks
              </label>
              <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">
                {options.gapSeconds.toFixed(1)}s
              </span>
            </div>
            <input
              id="merge-gap"
              type="range"
              min={0}
              max={2}
              step={0.1}
              value={options.gapSeconds}
              onChange={(event) => setOptions({...options, gapSeconds: Number(event.target.value)})}
              className="mt-1.5 w-full accent-blue-600"
            />
          </div>

          <div>
            <label htmlFor="merge-filename" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Output Filename
            </label>
            <input
              id="merge-filename"
              type="text"
              value={options.outputName}
              onChange={(event) => setOptions({...options, outputName: event.target.value})}
              placeholder="merged-audio"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-blue-600 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <div className="border-t border-slate-200 pt-4 dark:border-blue-400/12">
            <button
              type="button"
              disabled={tracks.length < 2 || isProcessing}
              onClick={mergeAll}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
              {isProcessing ? 'Merging Audio...' : `Merge ${tracks.length} Tracks`}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
