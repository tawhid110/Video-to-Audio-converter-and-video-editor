import React, {useEffect} from 'react';
import {Download, Play, Trash2} from 'lucide-react';
import {EmptyState} from '../../../shared/components/EmptyState';
import {FileDropzone} from '../../../shared/components/FileDropzone';
import {ProgressBar} from '../../../shared/components/ProgressBar';
import {LargeFileWarning} from '../../../shared/components/LargeFileWarning';
import {ProcessingActions} from '../../../shared/components/ProcessingActions';
import {formatBytes, formatDuration} from '../../../shared/utils/formatters';
import {useAudioStudio} from '../hooks/useAudioStudio';
import type {
  AudioBitrate,
  AudioChannelLayout,
  AudioOutputFormat,
  AudioSampleRate,
  AudioSpeedFactor,
} from '../types';
import {WaveformTrimmer} from './WaveformTrimmer';

const FORMATS: AudioOutputFormat[] = ['mp3', 'wav', 'ogg', 'm4a', 'flac'];
const BITRATES: AudioBitrate[] = ['128k', '192k', '256k', '320k'];
const SAMPLE_RATES: AudioSampleRate[] = [44100, 48000];
const SPEEDS: AudioSpeedFactor[] = [0.5, 0.75, 1, 1.25, 1.5, 2];

export interface AudioStudioPreset {
  format?: AudioOutputFormat;
  speed?: AudioSpeedFactor;
  ringtoneFade?: boolean;
  token?: number;
}

interface AudioStudioViewProps {
  preset?: AudioStudioPreset;
}

export const AudioStudioView: React.FC<AudioStudioViewProps> = ({preset}) => {
  const {
    track,
    options,
    setOptions,
    result,
    isProcessing,
    progress,
    statusMessage,
    errorMessage,
    loadFiles,
    loadSampleAudio,
    updateTrim,
    convert,
    downloadResult,
    clearTrack,
  } = useAudioStudio();

  useEffect(() => {
    if (!preset) return;
    setOptions((prev) => ({
      ...prev,
      format: preset.format ?? prev.format,
      speed: preset.speed ?? prev.speed,
      ringtoneFade: preset.ringtoneFade ?? prev.ringtoneFade,
    }));
  }, [preset?.format, preset?.speed, preset?.ringtoneFade, preset?.token, setOptions]);

  const lossless = options.format === 'wav' || options.format === 'flac';

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-[-0.015em] text-slate-900 dark:text-white">
          Audio Studio
        </h1>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          Cut waveforms, adjust speed and volume, create ringtones with smooth fades, and convert formats offline.
        </p>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>{errorMessage}</span>
            {track && <ProcessingActions isProcessing={isProcessing} onRetry={convert} />}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px] lg:items-start">
        <div className="space-y-5">
          <FileDropzone
            accept="audio/*,video/mp4,video/webm"
            multiple={false}
            title="Drop an audio file to cut, speed up, or convert"
            description="WAV, MP3, OGG, FLAC, M4A · Native Web Audio engine + FFmpeg WASM"
            onFilesSelected={loadFiles}
            sampleActionLabel={track ? 'Load Sample Audio' : undefined}
            onLoadSample={track ? loadSampleAudio : undefined}
          />
          {track && <LargeFileWarning files={[track.file]} kind="audio" />}

          {track ? (
            <div className="rounded-2xl border border-blue-200/80 bg-white p-5 space-y-5 dark:border-blue-400/12 dark:bg-[#15223b]">
              <div className="flex items-start justify-between gap-4 border-b border-slate-200 pb-4 dark:border-blue-400/12">
                <div className="min-w-0">
                  <h2 className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {track.file.name}
                  </h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="tabular-metric">{formatDuration(track.duration)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-metric">{track.sampleRate} Hz</span>
                    <span aria-hidden="true">·</span>
                    <span>{track.channels === 1 ? 'Mono' : `${track.channels}ch Stereo`}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-metric">{formatBytes(track.file.size)}</span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={clearTrack}
                  aria-label="Remove loaded audio track"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-red-600 dark:hover:bg-slate-800"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <audio controls src={track.objectUrl} className="w-full h-10" />

              <WaveformTrimmer
                peaks={track.peaks}
                duration={track.duration}
                trimStart={options.trimStart}
                trimEnd={options.trimEnd}
                onChangeTrim={updateTrim}
              />

              {isProcessing && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="min-w-[220px] flex-1">
                    <ProgressBar value={progress} label={statusMessage || 'Encoding audio...'} />
                  </div>
                  <ProcessingActions isProcessing={isProcessing} />
                </div>
              )}

              {result && !isProcessing && (
                <div
                  data-testid="audio-export-ready"
                  className="border-t border-slate-200 pt-4 space-y-3 dark:border-blue-400/12"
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
                      onClick={downloadResult}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-500 whitespace-nowrap"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      Download {result.format.toUpperCase()}
                    </button>
                  </div>
                  <audio controls src={result.url} className="w-full h-10" />
                </div>
              )}
            </div>
          ) : (
            <EmptyState
              title="No audio loaded"
              description="Drop an audio track above or synthesize a real 3-second stereo harmonic WAV sample to test cutting, speed changes, ringtone fades, and conversion."
              actionLabel="Generate Sample Audio"
              onAction={loadSampleAudio}
            />
          )}
        </div>

        <aside className="rounded-2xl border border-blue-200/80 bg-white p-5 space-y-5 dark:border-blue-400/12 dark:bg-[#15223b]">
          <div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Audio Controls</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              WAV renders instantaneously via Web Audio. MP3, OGG, M4A, and FLAC encode via FFmpeg WASM.
            </p>
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Target Format</span>
            <div className="mt-2 grid grid-cols-5 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {FORMATS.map((fmt) => (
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
              <span className="font-medium text-slate-700 dark:text-slate-300">Playback Speed</span>
              <span className="tabular-metric font-semibold text-slate-900 dark:text-sky-300">{options.speed}x</span>
            </div>
            <div className="mt-2 grid grid-cols-6 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
              {SPEEDS.map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => setOptions({...options, speed: spd})}
                  className={`tabular-metric rounded-md py-1.5 text-xs font-medium transition-colors ${
                    options.speed === spd
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="audio-volume-slider" className="font-medium text-slate-700 dark:text-slate-300">
                Volume Gain
              </label>
              <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">
                {options.volumePercent}%
              </span>
            </div>
            <input
              id="audio-volume-slider"
              type="range"
              min={50}
              max={200}
              step={5}
              value={options.volumePercent}
              onChange={(event) => setOptions({...options, volumePercent: Number(event.target.value)})}
              className="mt-1.5 w-full accent-blue-600"
            />
          </div>

          <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
            <input
              type="checkbox"
              checked={options.ringtoneFade}
              onChange={(event) => setOptions({...options, ringtoneFade: event.target.checked})}
              className="h-4 w-4 rounded border-slate-300 accent-blue-600"
            />
            Ringtone fade-in &amp; fade-out envelope
          </label>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="audio-sample-rate" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Sample Rate
              </label>
              <select
                id="audio-sample-rate"
                value={options.sampleRate}
                onChange={(event) => setOptions({...options, sampleRate: Number(event.target.value) as AudioSampleRate})}
                className="tabular-metric mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {SAMPLE_RATES.map((sr) => (
                  <option key={sr} value={sr}>
                    {sr / 1000} kHz
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="audio-channels" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Channels
              </label>
              <select
                id="audio-channels"
                value={options.channels}
                onChange={(event) => setOptions({...options, channels: event.target.value as AudioChannelLayout})}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                <option value="stereo">Stereo (2ch)</option>
                <option value="mono">Mono (1ch)</option>
              </select>
            </div>
          </div>

          {!lossless && (
            <div>
              <label htmlFor="audio-bitrate" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Bitrate
              </label>
              <select
                id="audio-bitrate"
                value={options.bitrate}
                onChange={(event) => setOptions({...options, bitrate: event.target.value as AudioBitrate})}
                className="tabular-metric mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              >
                {BITRATES.map((br) => (
                  <option key={br} value={br}>
                    {br}bps
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="border-t border-slate-200 pt-4 dark:border-blue-400/12">
            <button
              type="button"
              disabled={!track || isProcessing}
              onClick={convert}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
            >
              <Play className="h-3.5 w-3.5" aria-hidden="true" />
              {isProcessing ? 'Encoding Audio...' : `Export ${options.format.toUpperCase()} Audio`}
            </button>
          </div>
        </aside>
      </div>
    </div>
  );
};
