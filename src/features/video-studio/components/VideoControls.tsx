import React from 'react';
import {Play} from 'lucide-react';
import type {
  ExtractedAudioFormat,
  VideoContainerFormat,
  VideoProcessOptions,
  VideoResolutionScale,
  VideoSpeedFactor,
  VideoToolMode,
} from '../types';

interface VideoControlsProps {
  options: VideoProcessOptions;
  onChange: (next: VideoProcessOptions) => void;
  hasClip: boolean;
  isProcessing: boolean;
  onRun: () => void;
}

const MODES: {value: VideoToolMode; label: string}[] = [
  {value: 'trim', label: 'Cut'},
  {value: 'compress', label: 'Compress'},
  {value: 'speed', label: 'Speed'},
  {value: 'gif', label: 'GIF'},
  {value: 'extract-audio', label: 'Audio'},
];

const SPEEDS: VideoSpeedFactor[] = [0.5, 0.75, 1.25, 1.5, 2];

export const VideoControls: React.FC<VideoControlsProps> = ({
  options,
  onChange,
  hasClip,
  isProcessing,
  onRun,
}) => {
  const actionLabelMap: Record<VideoToolMode, string> = {
    trim: `Cut & Export ${options.format.toUpperCase()}`,
    compress: `Export ${options.format.toUpperCase()} Video`,
    speed: `Export at ${options.speed}x Speed`,
    gif: 'Create Animated GIF',
    'extract-audio': `Extract ${options.audioFormat.toUpperCase()} Audio`,
  };

  return (
    <aside className="rounded-2xl border border-blue-200/80 bg-white p-5 space-y-5 dark:border-blue-400/12 dark:bg-[#15223b]">
      <div>
        <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Video Controls</h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Executed strictly client-side with FFmpeg WebAssembly.
        </p>
      </div>

      <div>
        <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Mode</span>
        <div className="mt-2 grid grid-cols-5 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
          {MODES.map((mode) => (
            <button
              key={mode.value}
              type="button"
              onClick={() => onChange({...options, mode: mode.value})}
              className={`rounded-md px-1.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                options.mode === mode.value
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
              }`}
            >
              {mode.label}
            </button>
          ))}
        </div>
      </div>

      {(options.mode === 'trim' || options.mode === 'compress' || options.mode === 'speed') && (
        <div>
          <label htmlFor="video-format" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
            Output Container
          </label>
          <select
            id="video-format"
            value={options.format}
            onChange={(event) => onChange({...options, format: event.target.value as VideoContainerFormat})}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          >
            <option value="mp4">MP4 (H.264)</option>
            <option value="webm">WebM (VP8)</option>
          </select>
        </div>
      )}

      {options.mode === 'speed' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">Playback Speed</span>
            <span className="tabular-metric font-semibold text-slate-900 dark:text-sky-300">{options.speed}x</span>
          </div>
          <div className="grid grid-cols-5 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {SPEEDS.map((spd) => (
              <button
                key={spd}
                type="button"
                onClick={() => onChange({...options, speed: spd})}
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
      )}

      {options.mode === 'compress' && (
        <div className="space-y-4">
          <div>
            <label htmlFor="video-scale" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
              Resolution
            </label>
            <select
              id="video-scale"
              value={options.resolution}
              onChange={(event) => onChange({...options, resolution: event.target.value as VideoResolutionScale})}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            >
              <option value="original">Original</option>
              <option value="1080">1080p max</option>
              <option value="720">720p max</option>
              <option value="480">480p max</option>
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="video-crf" className="font-medium text-slate-700 dark:text-slate-300">
                Compression (CRF)
              </label>
              <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">{options.crf}</span>
            </div>
            <input
              id="video-crf"
              type="range"
              min={18}
              max={34}
              step={1}
              value={options.crf}
              onChange={(event) => onChange({...options, crf: Number(event.target.value)})}
              className="mt-1.5 w-full accent-blue-600"
            />
            <div className="mt-1 flex justify-between text-[11px] text-slate-400">
              <span>Higher quality</span>
              <span>Smaller file</span>
            </div>
          </div>
        </div>
      )}

      {(options.mode === 'trim' || options.mode === 'compress' || options.mode === 'speed') && (
        <label className="flex items-center gap-2.5 text-xs text-slate-700 dark:text-slate-300">
          <input
            type="checkbox"
            checked={options.muteAudio}
            onChange={(event) => onChange({...options, muteAudio: event.target.checked})}
            className="h-4 w-4 rounded border-slate-300 accent-blue-600"
          />
          Strip audio track (mute video)
        </label>
      )}

      {options.mode === 'gif' && (
        <div className="space-y-4">
          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="gif-fps" className="font-medium text-slate-700 dark:text-slate-300">
                Frame Rate
              </label>
              <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">{options.gifFps} fps</span>
            </div>
            <input
              id="gif-fps"
              type="range"
              min={6}
              max={20}
              step={1}
              value={options.gifFps}
              onChange={(event) => onChange({...options, gifFps: Number(event.target.value)})}
              className="mt-1.5 w-full accent-blue-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between text-xs">
              <label htmlFor="gif-width" className="font-medium text-slate-700 dark:text-slate-300">
                Output Width
              </label>
              <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">{options.gifWidth} px</span>
            </div>
            <input
              id="gif-width"
              type="range"
              min={240}
              max={720}
              step={40}
              value={options.gifWidth}
              onChange={(event) => onChange({...options, gifWidth: Number(event.target.value)})}
              className="mt-1.5 w-full accent-blue-600"
            />
          </div>
        </div>
      )}

      {options.mode === 'extract-audio' && (
        <div>
          <span className="block text-xs font-medium text-slate-700 dark:text-slate-300">Audio Format</span>
          <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-slate-100 p-1 dark:bg-slate-900">
            {(['mp3', 'wav'] as ExtractedAudioFormat[]).map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => onChange({...options, audioFormat: fmt})}
                className={`rounded-md py-1.5 text-xs font-medium uppercase transition-colors ${
                  options.audioFormat === fmt
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-blue-600 dark:text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400'
                }`}
              >
                {fmt}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="border-t border-slate-200 pt-4 dark:border-blue-400/12">
        <button
          type="button"
          disabled={!hasClip || isProcessing}
          onClick={onRun}
          className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
        >
          <Play className="h-3.5 w-3.5" aria-hidden="true" />
          {isProcessing ? 'Processing Video...' : actionLabelMap[options.mode]}
        </button>
      </div>
    </aside>
  );
};
