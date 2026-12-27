import {ffmpegService} from '../../shared/ffmpeg/ffmpegService';
import {buildOutputFilename} from '../../shared/utils/formatters';
import {logFeatureError} from '../../shared/utils/logger';
import {encodeStereoWavBytes} from './logic';
import type {AudioMergeOptions, AudioMergeTrack} from './types';

export async function inspectMergeAudioFile(file: File): Promise<AudioMergeTrack> {
  const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const decoded = await ctx.decodeAudioData((await file.arrayBuffer()).slice(0));
    return {
      id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      file,
      duration: decoded.duration,
      sampleRate: decoded.sampleRate,
      channels: decoded.numberOfChannels,
    };
  } catch (error) {
    throw new Error(logFeatureError('audio-merger', 'inspectMergeAudioFile', error));
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

export async function mergeAudioTracks(
  tracks: readonly AudioMergeTrack[],
  options: AudioMergeOptions,
  onProgress?: (ratio: number) => void,
  onStatus?: (message: string) => void,
): Promise<{blob: Blob; filename: string; durationSec: number}> {
  if (tracks.length < 2) {
    throw new Error('Add at least 2 audio tracks to merge.');
  }

  const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    onStatus?.('Decoding audio tracks in browser memory...');
    const decodedBuffers: AudioBuffer[] = [];
    for (let i = 0; i < tracks.length; i += 1) {
      const buf = await ctx.decodeAudioData((await tracks[i].file.arrayBuffer()).slice(0));
      decodedBuffers.push(buf);
      onProgress?.(((i + 1) / tracks.length) * 0.45);
    }

    const targetRate = 44100;
    const gapSec = Math.max(0, Math.min(3, options.gapSeconds || 0));
    const totalDuration = decodedBuffers.reduce(
      (sum, buf, idx) => sum + buf.duration + (idx < decodedBuffers.length - 1 ? gapSec : 0),
      0,
    );
    const totalFrames = Math.max(1, Math.round(totalDuration * targetRate));

    onStatus?.('Stitching tracks sequentially via Web Audio...');
    const offline = new OfflineAudioContext(2, totalFrames, targetRate);
    let cursor = 0;
    for (const buffer of decodedBuffers) {
      const src = offline.createBufferSource();
      src.buffer = buffer;
      src.connect(offline.destination);
      src.start(cursor);
      cursor += buffer.duration + gapSec;
    }

    const rendered = await offline.startRendering();
    onProgress?.(0.75);

    const wavBytes = encodeStereoWavBytes(
      rendered.getChannelData(0),
      rendered.getChannelData(1),
      rendered.sampleRate,
    );

    const baseName = options.outputName.trim() || 'merged-audio';
    if (options.format === 'wav') {
      onProgress?.(1);
      return {
        blob: new Blob([wavBytes.slice().buffer], {type: 'audio/wav'}),
        filename: buildOutputFilename(baseName, 'wav'),
        durationSec: rendered.duration,
      };
    }

    onStatus?.('Encoding merged MP3 via FFmpeg WebAssembly...');
    const stamp = Date.now();
    const inputName = `merged_in_${stamp}.wav`;
    const outputName = `merged_out_${stamp}.mp3`;
    const mp3Bytes = await ffmpegService.runTranscode({
      inputName,
      inputData: wavBytes,
      outputName,
      args: ['-i', inputName, '-c:a', 'libmp3lame', '-b:a', '192k', outputName],
      onProgress: (r) => onProgress?.(0.75 + r * 0.25),
      onLog: onStatus,
    });

    return {
      blob: new Blob([mp3Bytes.slice().buffer], {type: 'audio/mpeg'}),
      filename: buildOutputFilename(baseName, 'mp3'),
      durationSec: rendered.duration,
    };
  } catch (error) {
    throw new Error(logFeatureError('audio-merger', 'mergeAudioTracks', error));
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

function synthChordWavFile(name: string, freqs: number[], durationSec: number): File {
  const sampleRate = 44100;
  const frames = Math.round(sampleRate * durationSec);
  const left = new Float32Array(frames);
  const right = new Float32Array(frames);

  for (let i = 0; i < frames; i += 1) {
    const t = i / sampleRate;
    const env = Math.min(1, t / 0.1) * Math.min(1, (durationSec - t) / 0.25) * 0.26;
    let l = 0;
    let r = 0;
    for (let k = 0; k < freqs.length; k += 1) {
      l += Math.sin(2 * Math.PI * freqs[k] * t);
      r += Math.sin(2 * Math.PI * freqs[k] * 1.003 * t + k * 0.3);
    }
    left[i] = (l / freqs.length) * env;
    right[i] = (r / freqs.length) * env;
  }

  const bytes = encodeStereoWavBytes(left, right, sampleRate);
  return new File([bytes.slice().buffer], name, {type: 'audio/wav'});
}

export function createSampleMergeAudioFiles(): File[] {
  return [
    synthChordWavFile('part-01-intro-chord.wav', [220, 261.63, 329.63], 2.0),
    synthChordWavFile('part-02-resolve-chord.wav', [293.66, 369.99, 440], 2.5),
  ];
}
