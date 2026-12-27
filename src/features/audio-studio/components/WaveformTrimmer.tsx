import React, {useEffect, useRef} from 'react';
import {formatDuration} from '../../../shared/utils/formatters';

interface WaveformTrimmerProps {
  peaks: readonly number[];
  duration: number;
  trimStart: number;
  trimEnd: number;
  onChangeTrim: (start: number, end: number) => void;
}

export const WaveformTrimmer: React.FC<WaveformTrimmerProps> = ({
  peaks,
  duration,
  trimStart,
  trimEnd,
  onChangeTrim,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth || 640;
    const height = 104;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    ctx.clearRect(0, 0, width, height);

    const startRatio = duration > 0 ? trimStart / duration : 0;
    const endRatio = duration > 0 ? trimEnd / duration : 1;
    const startX = startRatio * width;
    const endX = endRatio * width;

    ctx.fillStyle = 'rgba(37, 99, 235, 0.08)';
    ctx.fillRect(startX, 0, Math.max(0, endX - startX), height);

    const barCount = peaks.length || 1;
    const slotWidth = width / barCount;
    const barWidth = Math.max(2, slotWidth - 2);
    const centerY = height / 2;

    for (let i = 0; i < barCount; i += 1) {
      const x = i * slotWidth;
      const ratio = i / barCount;
      const active = ratio >= startRatio && ratio <= endRatio;
      const ampHeight = Math.max(6, peaks[i] * (height - 20));
      ctx.fillStyle = active ? '#2563eb' : '#94a3b8';
      ctx.fillRect(x, centerY - ampHeight / 2, barWidth, ampHeight);
    }

    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(startX, 0, 2, height);
    ctx.fillRect(Math.max(0, endX - 2), 0, 2, height);
  }, [peaks, duration, trimStart, trimEnd]);

  const clipLength = Math.max(0, trimEnd - trimStart);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Trim Selection</span>
        <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">
          {formatDuration(trimStart)} → {formatDuration(trimEnd)} ({formatDuration(clipLength)})
        </span>
      </div>

      <canvas
        ref={canvasRef}
        data-testid="audio-waveform-canvas"
        aria-label="Audio waveform visualization"
        className="h-[104px] w-full rounded-lg border border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-950"
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="audio-trim-start" className="text-slate-600 dark:text-slate-300">
              Start Time (sec)
            </label>
            <span className="tabular-metric text-slate-500">{formatDuration(trimStart)}</span>
          </div>
          <input
            id="audio-trim-start"
            type="range"
            min={0}
            max={Math.max(0.1, duration - 0.1)}
            step={0.1}
            value={trimStart}
            onChange={(event) => onChangeTrim(Number(event.target.value), trimEnd)}
            className="mt-1.5 w-full accent-blue-600"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="audio-trim-end" className="text-slate-600 dark:text-slate-300">
              End Time (sec)
            </label>
            <span className="tabular-metric text-slate-500">{formatDuration(trimEnd)}</span>
          </div>
          <input
            id="audio-trim-end"
            type="range"
            min={0.1}
            max={Math.max(0.1, duration)}
            step={0.1}
            value={trimEnd}
            onChange={(event) => onChangeTrim(trimStart, Number(event.target.value))}
            className="mt-1.5 w-full accent-blue-600"
          />
        </div>
      </div>
    </div>
  );
};
