import {ffmpegService} from '../../shared/ffmpeg/ffmpegService';
import {logFeatureError} from '../../shared/utils/logger';

function extractFileExtension(fileName: string): string {
  const match = fileName.toLowerCase().match(/\.([a-z0-9]+)$/);
  return match ? match[1] : 'mp4';
}
import {buildVideoMergeFfmpegArgs, calculateTotalVideoDuration} from './logic';
import type {VideoMergeClip, VideoMergeOptions, VideoMergeResult} from './types';

function readVideoMetadata(url: string): Promise<{durationSec: number; width: number; height: number}> {
  return new Promise((resolve) => {
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;

    const timeout = window.setTimeout(() => {
      resolve({durationSec: 0, width: 0, height: 0});
    }, 3000);

    video.onloadedmetadata = () => {
      window.clearTimeout(timeout);
      const durationSec = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 0;
      resolve({
        durationSec,
        width: video.videoWidth || 0,
        height: video.videoHeight || 0,
      });
    };

    video.onerror = () => {
      window.clearTimeout(timeout);
      resolve({durationSec: 0, width: 0, height: 0});
    };

    video.src = url;
  });
}

export async function inspectMergeVideoFile(file: File): Promise<VideoMergeClip> {
  const previewUrl = URL.createObjectURL(file);
  const meta = await readVideoMetadata(previewUrl);
  return {
    id: `${file.name}-${file.size}-${crypto.randomUUID()}`,
    file,
    previewUrl,
    durationSec: meta.durationSec,
    width: meta.width,
    height: meta.height,
  };
}

export async function mergeVideoClips(
  clips: VideoMergeClip[],
  options: VideoMergeOptions,
  callbacks: {
    onProgress: (ratio: number) => void;
    onStatus: (message: string) => void;
  },
): Promise<VideoMergeResult> {
  if (clips.length < 2) {
    throw new Error('Add at least 2 video clips to merge.');
  }

  try {
    callbacks.onStatus('Preparing video clips for FFmpeg merge...');
    const inputs: {name: string; data: Uint8Array}[] = [];

    for (let i = 0; i < clips.length; i += 1) {
      const clip = clips[i];
      const ext = extractFileExtension(clip.file.name);
      const bytes = new Uint8Array(await clip.file.arrayBuffer());
      inputs.push({name: `clip_${i}.${ext}`, data: bytes});
    }

    const outputName = `merged.${options.format}`;
    const args = buildVideoMergeFfmpegArgs(
      inputs.map((item) => item.name),
      outputName,
      options,
    );

    callbacks.onStatus('Merging video clips with FFmpeg WebAssembly...');
    const outputBytes = await ffmpegService.runMultiInputTranscode({
      inputs,
      outputName,
      args,
      onProgress: callbacks.onProgress,
      onLog: (msg) => {
        if (msg.includes('Downloading') || msg.includes('frame=')) {
          callbacks.onStatus(msg);
        }
      },
    });

    const mimeType = options.format === 'mp4' ? 'video/mp4' : 'video/webm';
    const blob = new Blob([outputBytes.slice().buffer], {type: mimeType});
    const url = URL.createObjectURL(blob);

    return {
      blob,
      url,
      fileName: `offline-studio-merged-${clips.length}clips.${options.format}`,
      size: blob.size,
      clipCount: clips.length,
      estimatedDurationSec: calculateTotalVideoDuration(clips),
    };
  } catch (error) {
    logFeatureError('video-merger', 'mergeVideoClips', error);
    throw error;
  }
}

async function recordAnimatedClip(options: {
  fileName: string;
  label: string;
  bgStart: string;
  bgEnd: string;
  accent: string;
  durationMs: number;
}): Promise<File> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder is unavailable in this browser.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8')
    ? 'video/webm;codecs=vp8'
    : 'video/webm';

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, {mimeType});
  const chunks: Blob[] = [];

  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, {type: 'video/webm'}));
    recorder.onerror = () => reject(new Error('Failed to record sample video clip.'));
  });

  const drawFrame = (progress: number) => {
    const gradient = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, options.bgStart);
    gradient.addColorStop(1, options.bgEnd);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = options.accent;
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let x = 0; x <= canvas.width; x += 12) {
      const y = 195 + Math.sin(x * 0.025 + progress * Math.PI * 4) * 34;
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = '700 30px sans-serif';
    ctx.fillText(options.label, 36, 76);

    ctx.fillStyle = 'rgba(226, 232, 240, 0.85)';
    ctx.font = '500 18px monospace';
    ctx.fillText(`Frame ${(progress * (options.durationMs / 1000)).toFixed(2)}s`, 36, 112);

    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fillRect(36, 304, 568, 12);
    ctx.fillStyle = options.accent;
    ctx.fillRect(36, 304, Math.round(568 * progress), 12);
  };

  drawFrame(0);
  recorder.start();
  const totalFrames = Math.max(24, Math.round(options.durationMs / 35));
  for (let frame = 0; frame < totalFrames; frame += 1) {
    drawFrame(frame / (totalFrames - 1));
    await new Promise((resolve) => window.setTimeout(resolve, 35));
  }

  recorder.stop();
  const blob = await done;
  stream.getTracks().forEach((track) => track.stop());
  return new File([blob], options.fileName, {type: 'video/webm'});
}

export async function createSampleMergeVideoClips(): Promise<File[]> {
  try {
    const clip1 = await recordAnimatedClip({
      fileName: 'clip-01-cobalt-intro.webm',
      label: 'Clip 01 · Cobalt Wave',
      bgStart: '#0b1221',
      bgEnd: '#1d4ed8',
      accent: '#38bdf8',
      durationMs: 1400,
    });
    const clip2 = await recordAnimatedClip({
      fileName: 'clip-02-sky-outro.webm',
      label: 'Clip 02 · Sky Pulse',
      bgStart: '#0f172a',
      bgEnd: '#0284c7',
      accent: '#7dd3fc',
      durationMs: 1400,
    });
    return [clip1, clip2];
  } catch (error) {
    logFeatureError('video-merger', 'createSampleMergeVideoClips', error);
    throw error;
  }
}
