import React from 'react';
import {ArrowDown, ArrowUp, Download, Film, Layers, Trash2} from 'lucide-react';
import {EmptyState} from '../../../shared/components/EmptyState';
import {FileDropzone} from '../../../shared/components/FileDropzone';
import {ProgressBar} from '../../../shared/components/ProgressBar';
import {LargeFileWarning} from '../../../shared/components/LargeFileWarning';
import {ProcessingActions} from '../../../shared/components/ProcessingActions';
import {formatBytes, formatDuration} from '../../../shared/utils/formatters';
import {calculateTotalVideoDuration} from '../logic';
import {useVideoMerger} from '../hooks/useVideoMerger';
import type {VideoMergeFormat, VideoMergeResolution} from '../types';

const RESOLUTIONS: {value: VideoMergeResolution; label: string}[] = [
  {value: '1280x720', label: '720p HD'},
  {value: '854x480', label: '480p Fast'},
  {value: '640x360', label: '360p Light'},
];

const FORMATS: {value: VideoMergeFormat; label: string}[] = [
  {value: 'mp4', label: 'MP4'},
  {value: 'webm', label: 'WebM'},
];

export const VideoMergerView: React.FC = () => {
  const {
    clips,
    options,
    setOptions,
    result,
    isMerging,
    isGeneratingSamples,
    progress,
    statusMessage,
    errorMessage,
    addFiles,
    loadSampleClips,
    moveClip,
    removeClip,
    clearAll,
    runMerge,
    downloadMerged,
  } = useVideoMerger();

  const totalDuration = calculateTotalVideoDuration(clips);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-[-0.015em] text-slate-900 dark:text-slate-100">
            Video Merger
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Combine multiple video clips in order with normalized resolution using client-side FFmpeg WASM.
          </p>
        </div>
        {clips.length > 0 && (
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 dark:border-blue-400/20 dark:bg-[#15223b] dark:text-slate-200 dark:hover:bg-[#1b2c4e]"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear All
          </button>
        )}
      </div>

      <FileDropzone
        accept="video/*,.mp4,.webm,.mov,.mkv"
        multiple
        title="Drop video clips to stitch together"
        description="Add 2 or more MP4, WebM, MOV, or MKV clips — normalized and joined in order"
        onFilesSelected={addFiles}
        sampleActionLabel={clips.length > 0 ? 'Add 2 Sample Clips' : undefined}
        onLoadSample={clips.length > 0 ? loadSampleClips : undefined}
        sampleBusy={isGeneratingSamples}
      />
      {clips.length > 0 && (
        <LargeFileWarning files={clips.map((clip) => clip.file)} kind="video" />
      )}

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            {clips.length >= 2 && <ProcessingActions isProcessing={isMerging} onRetry={runMerge} />}
          </div>
        </div>
      )}

      {clips.length === 0 ? (
        <EmptyState
          title="No video clips queued yet"
          description="Drop two or more video files above, or generate 2 real animated WebM clips locally to test the video merger."
          actionLabel={isGeneratingSamples ? 'Recording Sample Clips...' : 'Generate 2 Sample Clips'}
          onAction={isGeneratingSamples ? undefined : loadSampleClips}
        />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
          <div className="space-y-3" data-testid="video-merge-queue">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
              <span>{clips.length} clips in playback order</span>
              <span className="tabular-metric">
                Combined ~{formatDuration(totalDuration)}
              </span>
            </div>

            {clips.map((clip, index) => (
              <div
                key={clip.id}
                className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-blue-400/15 dark:bg-[#15223b]"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-blue-600/10 text-xs font-bold text-blue-600 dark:bg-sky-400/15 dark:text-sky-300 tabular-metric">
                    {index + 1}
                  </span>
                  <video
                    src={clip.previewUrl}
                    muted
                    playsInline
                    className="h-12 w-20 shrink-0 rounded-lg bg-slate-950 object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {clip.file.name}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 tabular-metric">
                      {clip.width > 0 ? `${clip.width}×${clip.height} · ` : ''}
                      {formatDuration(clip.durationSec)} · {formatBytes(clip.file.size)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    aria-label={`Move ${clip.file.name} up`}
                    disabled={index === 0 || isMerging}
                    onClick={() => moveClip(index, -1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-blue-400/15 dark:text-slate-300 dark:hover:bg-[#1b2c4e]"
                  >
                    <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${clip.file.name} down`}
                    disabled={index === clips.length - 1 || isMerging}
                    onClick={() => moveClip(index, 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 disabled:opacity-40 dark:border-blue-400/15 dark:text-slate-300 dark:hover:bg-[#1b2c4e]"
                  >
                    <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Remove ${clip.file.name}`}
                    disabled={isMerging}
                    onClick={() => removeClip(clip.id)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-500 transition-colors hover:border-red-300 hover:text-red-600 disabled:opacity-40 dark:border-blue-400/15 dark:text-slate-400 dark:hover:border-red-900 dark:hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <aside className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 dark:border-blue-400/15 dark:bg-[#15223b]">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100">
              <Layers className="h-4 w-4 text-blue-600 dark:text-sky-400" aria-hidden="true" />
              Merge Settings
            </h2>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Normalized Resolution
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {RESOLUTIONS.map((res) => (
                  <button
                    key={res.value}
                    type="button"
                    onClick={() => setOptions((prev) => ({...prev, resolution: res.value}))}
                    className={`min-h-[38px] rounded-lg border px-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                      options.resolution === res.value
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-blue-400/20 dark:bg-[#0f1a2f] dark:text-slate-200'
                    }`}
                  >
                    {res.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-medium text-slate-600 dark:text-slate-400">
                Output Container
              </label>
              <div className="grid grid-cols-2 gap-2">
                {FORMATS.map((fmt) => (
                  <button
                    key={fmt.value}
                    type="button"
                    onClick={() => setOptions((prev) => ({...prev, format: fmt.value}))}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold transition-colors ${
                      options.format === fmt.value
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 dark:border-blue-400/20 dark:bg-[#0f1a2f] dark:text-slate-200'
                    }`}
                  >
                    {fmt.label}
                  </button>
                ))}
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={options.includeAudio}
                onChange={(event) =>
                  setOptions((prev) => ({...prev, includeAudio: event.target.checked}))
                }
                className="mt-0.5 h-4 w-4 rounded accent-blue-600"
              />
              <span>
                Include audio tracks (enable only when all clips contain audio)
              </span>
            </label>

            <button
              type="button"
              disabled={clips.length < 2 || isMerging}
              onClick={runMerge}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Film className="h-4 w-4" aria-hidden="true" />
              {isMerging ? 'Merging Videos...' : `Merge ${clips.length} Videos`}
            </button>

            {(isMerging || progress > 0) && (
              <div className="space-y-2">
                <ProgressBar
                  value={progress}
                  label={statusMessage || (isMerging ? 'Merging with FFmpeg WASM' : 'Complete')}
                />
                {isMerging && <ProcessingActions isProcessing={isMerging} />}
              </div>
            )}

            {result && (
              <div
                className="space-y-3 rounded-lg border border-emerald-200 bg-emerald-50/70 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/30"
                data-testid="video-merge-result"
              >
                <div className="flex items-center justify-between text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <span>Merged Video Ready</span>
                  <span className="tabular-metric">{formatBytes(result.size)}</span>
                </div>
                <video
                  src={result.url}
                  controls
                  playsInline
                  className="max-h-40 w-full rounded-lg bg-slate-950"
                />
                <button
                  type="button"
                  onClick={downloadMerged}
                  className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-600 px-3 text-xs font-semibold text-white transition-colors hover:bg-emerald-700"
                >
                  <Download className="h-3.5 w-3.5" aria-hidden="true" />
                  Download {result.fileName}
                </button>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
