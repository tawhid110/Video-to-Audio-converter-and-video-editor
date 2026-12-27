import {fetchFile} from '@ffmpeg/util';
import {ffmpegService} from '../../shared/ffmpeg/ffmpegService';
import {logFeatureError} from '../../shared/utils/logger';
import {
  buildAudioFfmpegArgs,
  buildAudioOutputFilename,
  clampTrimRange,
  encodePcm16Wav,
  getAudioMimeType,
} from './logic';
import type {AudioConvertOptions, AudioLoadedTrack} from './types';

function extractWaveformPeaks(buffer: AudioBuffer, barCount = 96): number[] {
  const channelData = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(channelData.length / barCount));
  const peaks: number[] = [];

  for (let i = 0; i < barCount; i += 1) {
    const start = i * step;
    const end = Math.min(channelData.length, start + step);
    let maxVal = 0;
    for (let j = start; j < end; j += 1) {
      const amp = Math.abs(channelData[j]);
      if (amp > maxVal) maxVal = amp;
    }
    peaks.push(Math.max(0.06, Math.min(1, maxVal)));
  }

  return peaks;
}

export async function analyzeAudioFile(file: File): Promise<AudioLoadedTrack> {
  const objectUrl = URL.createObjectURL(file);
  const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer.slice(0));
    const peaks = extractWaveformPeaks(decoded);
    return {
      file,
      objectUrl,
      duration: decoded.duration,
      sampleRate: decoded.sampleRate,
      channels: decoded.numberOfChannels,
      peaks,
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw new Error(logFeatureError('audio-studio', 'analyzeAudioFile', error));
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

async function encodeWavNative(
  file: File,
  options: AudioConvertOptions,
  duration: number,
  onProgress?: (ratio: number) => void,
): Promise<{blob: Blob; durationSec: number}> {
  onProgress?.(0.2);
  const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData((await file.arrayBuffer()).slice(0));
    const {start, end} = clampTrimRange(options.trimStart, options.trimEnd, duration || decoded.duration);
    const clipDuration = Math.max(0.1, end - start);
    const speed = Math.max(0.5, Math.min(2.0, options.speed || 1));
    const outDuration = Math.max(0.1, clipDuration / speed);
    const outChannels = options.channels === 'mono' ? 1 : 2;
    const frameCount = Math.max(1, Math.round(outDuration * options.sampleRate));

    onProgress?.(0.5);
    const offline = new OfflineAudioContext(outChannels, frameCount, options.sampleRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.playbackRate.value = speed;

    const gainNode = offline.createGain();
    const targetGain = Math.max(0.1, Math.min(2.0, (options.volumePercent || 100) / 100));
    if (options.ringtoneFade) {
      const fadeIn = Math.min(0.4, outDuration / 4);
      const fadeOut = Math.min(0.8, outDuration / 3);
      gainNode.gain.setValueAtTime(0.001, 0);
      gainNode.gain.linearRampToValueAtTime(targetGain, fadeIn);
      gainNode.gain.setValueAtTime(targetGain, Math.max(fadeIn, outDuration - fadeOut));
      gainNode.gain.linearRampToValueAtTime(0.001, outDuration);
    } else {
      gainNode.gain.setValueAtTime(targetGain, 0);
    }

    source.connect(gainNode);
    gainNode.connect(offline.destination);
    source.start(0, start, clipDuration);

    const rendered = await offline.startRendering();
    const channelArrays: Float32Array[] = [];
    for (let ch = 0; ch < rendered.numberOfChannels; ch += 1) {
      channelArrays.push(rendered.getChannelData(ch));
    }
    onProgress?.(0.9);
    const wavBytes = encodePcm16Wav(channelArrays, rendered.sampleRate);
    onProgress?.(1);
    return {
      blob: new Blob([wavBytes.slice().buffer], {type: 'audio/wav'}),
      durationSec: rendered.duration,
    };
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function convertAudioTrack(
  track: AudioLoadedTrack,
  options: AudioConvertOptions,
  onProgress?: (ratio: number) => void,
  onStatus?: (message: string) => void,
): Promise<{blob: Blob; filename: string; durationSec: number}> {
  const suffix = options.ringtoneFade
    ? 'ringtone'
    : Math.abs(options.speed - 1) > 0.01
      ? `${options.speed}x`
      : '';
  const filename = buildAudioOutputFilename(track.file.name, options.format, suffix);
  const {start, end} = clampTrimRange(options.trimStart, options.trimEnd, track.duration);
  const expectedDuration = Math.max(0.1, (end - start) / (options.speed || 1));

  try {
    if (options.format === 'wav') {
      onStatus?.('Rendering PCM-16 WAV via Web Audio...');
      const rendered = await encodeWavNative(track.file, options, track.duration, onProgress);
      return {blob: rendered.blob, filename, durationSec: rendered.durationSec};
    }

    onStatus?.(`Encoding ${options.format.toUpperCase()} with FFmpeg WebAssembly...`);
    const ext = track.file.name.split('.').pop()?.toLowerCase() || 'wav';
    const inputName = `audio_in_${Date.now()}.${ext}`;
    const outputName = `audio_out_${Date.now()}.${options.format}`;
    const inputData = await fetchFile(track.file);
    const args = buildAudioFfmpegArgs(inputName, outputName, options, track.duration);

    const outputBytes = await ffmpegService.runTranscode({
      inputName,
      inputData,
      outputName,
      args,
      onProgress,
      onLog: onStatus,
    });

    return {
      blob: new Blob([outputBytes.slice().buffer], {type: getAudioMimeType(options.format)}),
      filename,
      durationSec: expectedDuration,
    };
  } catch (error) {
    throw new Error(logFeatureError('audio-studio', 'convertAudioTrack', error));
  }
}

export function createSampleAudioFile(): File {
  const sampleRate = 44100;
  const durationSec = 3.0;
  const frameCount = Math.round(sampleRate * durationSec);
  const left = new Float32Array(frameCount);
  const right = new Float32Array(frameCount);
  const freqs = [220, 277.18, 329.63, 440];

  for (let i = 0; i < frameCount; i += 1) {
    const t = i / sampleRate;
    const attack = Math.min(1, t / 0.12);
    const release = Math.min(1, (durationSec - t) / 0.35);
    const pulse = 0.65 + 0.35 * Math.sin(2 * Math.PI * 1.5 * t);
    const env = attack * release * pulse * 0.28;

    let l = 0;
    let r = 0;
    for (let f = 0; f < freqs.length; f += 1) {
      l += Math.sin(2 * Math.PI * freqs[f] * t);
      r += Math.sin(2 * Math.PI * (freqs[f] * 1.002) * t + 0.25 * f);
    }
    left[i] = (l / freqs.length) * env;
    right[i] = (r / freqs.length) * env;
  }

  const wavBytes = encodePcm16Wav([left, right], sampleRate);
  return new File([wavBytes.slice().buffer], 'studio-harmonic-loop.wav', {type: 'audio/wav'});
}
