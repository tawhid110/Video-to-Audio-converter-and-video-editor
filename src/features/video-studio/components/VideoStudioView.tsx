import React, {useEffect} from 'react';
import {Download, Trash2} from 'lucide-react';
import {EmptyState} from '../../../shared/components/EmptyState';
import {FileDropzone} from '../../../shared/components/FileDropzone';
import {ProgressBar} from '../../../shared/components/ProgressBar';
import {LargeFileWarning} from '../../../shared/components/LargeFileWarning';
import {ProcessingActions} from '../../../shared/components/ProcessingActions';
import {formatBytes, formatDuration} from '../../../shared/utils/formatters';
import {useVideoStudio} from '../hooks/useVideoStudio';
import type {VideoResolutionScale, VideoSpeedFactor, VideoToolMode} from '../types';
import {VideoControls} from './VideoControls';

export interface VideoStudioPreset {
  mode?: VideoToolMode;
  crf?: number;
  resolution?: VideoResolutionScale;
  muteAudio?: boolean;
  speed?: VideoSpeedFactor;
  token?: number;
}

interface VideoStudioViewProps {
  preset?: VideoStudioPreset;
}

export const VideoStudioView: React.FC<VideoStudioViewProps> = ({preset}) => {
  const {
    clip,
    options,
    setOptions,
    result,
    isProcessing,
    isGeneratingSample,
    progress,
    statusMessage,
    errorMessage,
    loadFiles,
    loadSampleClip,
    runProcess,
    downloadOutput,
    clearClip,
  } = useVideoStudio();

  useEffect(() => {
    if (!preset) return;
    setOptions((prev) => ({
      ...prev,
      mode: preset.mode ?? prev.mode,
      crf: preset.crf ?? prev.crf,
      resolution: preset.resolution ?? prev.resolution,
      muteAudio: preset.muteAudio ?? prev.muteAudio,
      speed: preset.speed ?? prev.speed,
    }));
  }, [preset?.mode, preset?.crf, preset?.resolution, preset?.muteAudio, preset?.speed, preset?.token, setOptions]);

  const updateTrimStart = (value: number) => {
    if (!clip) return;
    const clamped = Math.max(0, Math.min(value, Math.max(0, options.trimEnd - 0.2)));
    setOptions({...options, trimStart: Number(clamped.toFixed(1))});
  };

  const updateTrimEnd = (value: number) => {
    if (!clip) return;
    const clamped = Math.min(clip.duration, Math.max(value, options.trimStart + 0.2));
    setOptions({...options, trimEnd: Number(clamped.toFixed(1))});
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
          Video Toolkit
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Cut clips, change speed, compress MP4/WebM, export GIFs, or extract audio locally via FFmpeg WASM.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            {clip && <ProcessingActions isProcessing={isProcessing} onRetry={runProcess} />}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-5">
          <FileDropzone
            accept="video/mp4,video/webm,video/quicktime,video/x-matroska"
            multiple={false}
            title="Drop a video clip to cut, speed up, or convert"
            description="MP4, WebM, MOV, MKV · Zero server uploads, runs inside local WebAssembly"
            onFilesSelected={loadFiles}
            sampleActionLabel={clip ? 'Load Sample Clip' : undefined}
            onLoadSample={clip ? loadSampleClip : undefined}
            sampleBusy={isGeneratingSample}
          />
          {clip && <LargeFileWarning files={[clip.file]} kind="video" />}

          {clip ? (
            <div className="rounded-2xl border border-blue-200/80 bg-white p-5 space-y-5 dark:border-blue-400/12 dark:bg-[#15223b]">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-blue-400/12">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {clip.file.name}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="tabular-metric">
                      {clip.width}×{clip.height}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-metric">{formatDuration(clip.duration)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-metric">{formatBytes(clip.file.size)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearClip}
                  aria-label="Remove loaded video clip"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <video
                controls
                src={clip.objectUrl}
                className="max-h-[340px] w-full rounded-lg bg-slate-950 object-contain"
              />

              {/* Interactive Video Range Cutter Controls */}
              <div className="space-y-3 border-t border-slate-200 pt-4 dark:border-blue-400/12">
                <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                  <span className="font-medium text-slate-700 dark:text-slate-200">Trim Range</span>
                  <span className="tabular-metric font-medium text-slate-900 dark:text-sky-300">
                    {formatDuration(options.trimStart)} → {formatDuration(options.trimEnd)} (
                    {formatDuration(Math.max(0, options.trimEnd - options.trimStart))})
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <label htmlFor="video-trim-start">Start Time</label>
                      <span className="tabular-metric">{formatDuration(options.trimStart)}</span>
                    </div>
                    <input
                      id="video-trim-start"
                      type="range"
                      min={0}
                      max={Math.max(0.2, clip.duration - 0.2)}
                      step={0.1}
                      value={options.trimStart}
                      onChange={(event) => updateTrimStart(Number(event.target.value))}
                      className="mt-1.5 w-full accent-blue-600"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-slate-500 dark:text-slate-400">
                      <label htmlFor="video-trim-end">End Time</label>
                      <span className="tabular-metric">{formatDuration(options.trimEnd)}</span>
                    </div>
                    <input
                      id="video-trim-end"
                      type="range"
                      min={0.2}
                      max={Math.max(0.2, clip.duration)}
                      step={0.1}
                      value={options.trimEnd}
                      onChange={(event) => updateTrimEnd(Number(event.target.value))}
                      className="mt-1.5 w-full accent-blue-600"
                    />
                  </div>
                </div>
              </div>

              {isProcessing && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-[220px] flex-1">
                    <ProgressBar value={progress} label={statusMessage || 'Transcoding video...'} />
                  </div>
                  <ProcessingActions isProcessing={isProcessing} />
                </div>
              )}

              {result && !isProcessing && (
                <div className="border-t border-slate-200 pt-4 space-y-3 dark:border-blue-400/12">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        Export Ready · {result.filename}
                      </p>
                      <p className="tabular-metric mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                        {formatBytes(result.size)} · {result.mimeType}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={downloadOutput}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-blue-500 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download Output
                    </button>
                  </div>

                  {result.mimeType.startsWith('image/') && (
                    <img
                      src={result.url}
                      alt="Generated GIF preview"
                      referrerPolicy="no-referrer"
                      className="max-h-60 rounded-lg border border-slate-200 dark:border-slate-800"
                    />
                  )}
                  {result.mimeType.startsWith('audio/') && <audio controls src={result.url} className="w-full h-10" />}
                  {result.mimeType.startsWith('video/') && (
                    <video controls src={result.url} className="max-h-60 w-full rounded-lg bg-slate-950" />
                  )}
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="No video clip loaded"
              description="Drop an MP4, WebM, or MOV video above, or record a 2-second test motion clip right in the browser to try cutting, speed changes, compression, and GIF export."
              actionLabel="Generate Sample Clip"
              onAction={loadSampleClip}
              actionBusy={isGeneratingSample}
            />
          )}
        </div>

        <VideoControls
          options={options}
          onChange={setOptions}
          hasClip={!!clip}
          isProcessing={isProcessing}
          onRun={runProcess}
        />
      </div>
    </div>
  );
};
