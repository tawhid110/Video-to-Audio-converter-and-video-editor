import {buildOutputFilename} from '../../shared/utils/formatters';
import type {AudioConvertOptions, AudioOutputFormat} from './types';

export const DEFAULT_AUDIO_OPTIONS: AudioConvertOptions = {
  format: 'mp3',
  bitrate: '192k',
  sampleRate: 44100,
  channels: 'stereo',
  trimStart: 0,
  trimEnd: 0,
  speed: 1,
  volumePercent: 100,
  ringtoneFade: false,
};

export function clampTrimRange(
  start: number,
  end: number,
  duration: number,
): {start: number; end: number} {
  const safeDuration = Math.max(0, Number.isFinite(duration) ? duration : 0);
  if (safeDuration === 0) return {start: 0, end: 0};
  const clampedStart = Math.max(0, Math.min(safeDuration, Number.isFinite(start) ? start : 0));
  const rawEnd = Number.isFinite(end) && end > 0 ? end : safeDuration;
  const clampedEnd = Math.max(clampedStart + 0.1, Math.min(safeDuration, rawEnd));
  return {
    start: Number(Math.min(clampedStart, Math.max(0, safeDuration - 0.1)).toFixed(2)),
    end: Number(Math.min(clampedEnd, safeDuration).toFixed(2)),
  };
}

export function getAudioMimeType(format: AudioOutputFormat): string {
  switch (format) {
    case 'wav':
      return 'audio/wav';
    case 'ogg':
      return 'audio/ogg';
    case 'm4a':
      return 'audio/mp4';
    case 'flac':
      return 'audio/flac';
    case 'mp3':
    default:
      return 'audio/mpeg';
  }
}

export function buildAudioFilterGraph(options: AudioConvertOptions, clipDurationSec: number): string | null {
  const filters: string[] = [];
  const speed = Math.max(0.5, Math.min(2.0, options.speed || 1));
  if (Math.abs(speed - 1) > 0.001) {
    filters.push(`atempo=${speed.toFixed(2)}`);
  }

  const gain = Math.max(0.1, Math.min(2.0, (options.volumePercent || 100) / 100));
  if (Math.abs(gain - 1) > 0.001) {
    filters.push(`volume=${gain.toFixed(2)}`);
  }

  if (options.ringtoneFade) {
    const outDuration = Math.max(0.2, clipDurationSec / speed);
    const fadeIn = Math.min(0.4, outDuration / 4);
    const fadeOut = Math.min(0.8, outDuration / 3);
    const fadeOutStart = Math.max(0, outDuration - fadeOut);
    filters.push(`afade=t=in:st=0:d=${fadeIn.toFixed(2)}`);
    filters.push(`afade=t=out:st=${fadeOutStart.toFixed(2)}:d=${fadeOut.toFixed(2)}`);
  }

  return filters.length > 0 ? filters.join(',') : null;
}

export function buildAudioFfmpegArgs(
  inputName: string,
  outputName: string,
  options: AudioConvertOptions,
  duration: number,
): string[] {
  const {start, end} = clampTrimRange(options.trimStart, options.trimEnd, duration);
  const clipDuration = Math.max(0.1, end - start);
  const args: string[] = [];

  if (start > 0) {
    args.push('-ss', start.toFixed(2));
  }
  args.push('-i', inputName);
  if (duration > 0 && end < duration - 0.05) {
    args.push('-t', clipDuration.toFixed(2));
  }

  const filterGraph = buildAudioFilterGraph(options, clipDuration);
  if (filterGraph) {
    args.push('-af', filterGraph);
  }

  args.push('-vn', '-ar', String(options.sampleRate), '-ac', options.channels === 'mono' ? '1' : '2');

  switch (options.format) {
    case 'mp3':
      args.push('-c:a', 'libmp3lame', '-b:a', options.bitrate);
      break;
    case 'ogg':
      args.push('-c:a', 'libvorbis', '-b:a', options.bitrate);
      break;
    case 'm4a':
      args.push('-c:a', 'aac', '-b:a', options.bitrate);
      break;
    case 'flac':
      args.push('-c:a', 'flac');
      break;
    case 'wav':
    default:
      args.push('-c:a', 'pcm_s16le');
      break;
  }

  args.push(outputName);
  return args;
}

export function buildAudioOutputFilename(
  originalName: string,
  format: AudioOutputFormat,
  suffix = '',
): string {
  return buildOutputFilename(originalName, format, suffix);
}

export function encodePcm16Wav(channels: readonly Float32Array[], sampleRate: number): Uint8Array {
  const numChannels = Math.max(1, channels.length);
  const frameCount = channels[0]?.length ?? 0;
  const bytesPerSample = 2;
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = frameCount * blockAlign;
  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  const writeStr = (offset: number, text: string) => {
    for (let i = 0; i < text.length; i += 1) {
      view.setUint8(offset + i, text.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let offset = 44;
  for (let i = 0; i < frameCount; i += 1) {
    for (let ch = 0; ch < numChannels; ch += 1) {
      const sample = Math.max(-1, Math.min(1, channels[ch][i] ?? 0));
      view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
      offset += 2;
    }
  }

  return new Uint8Array(buffer);
}
