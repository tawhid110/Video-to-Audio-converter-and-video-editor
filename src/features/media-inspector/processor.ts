import {formatDuration} from '../../shared/utils/formatters';
import {logFeatureError} from '../../shared/utils/logger';
import {
  calculateAverageBitrateKbps,
  detectContainerFromMagicBytes,
  formatAspectRatio,
  formatHexSignature,
} from './logic';
import type {MediaInspectionReport} from './types';

async function computeSha256Hex(buffer: ArrayBuffer): Promise<string> {
  if (!crypto?.subtle) return 'Unavailable in non-secure context';
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function inspectLocalMediaFile(file: File): Promise<MediaInspectionReport> {
  try {
    const buffer = await file.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    const detectedContainer = detectContainerFromMagicBytes(bytes);
    const hexSignature = formatHexSignature(bytes, 16);
    const sha256 = await computeSha256Hex(buffer);

    const specs: {label: string; value: string}[] = [];
    let category: MediaInspectionReport['category'] = 'other';
    let previewUrl: string | null = null;

    if (file.type.startsWith('image/')) {
      category = 'image';
      previewUrl = URL.createObjectURL(file);
      const dims = await new Promise<{w: number; h: number}>((resolve, reject) => {
        const img = new Image();
        img.onload = () => resolve({w: img.naturalWidth, h: img.naturalHeight});
        img.onerror = () => reject(new Error('Image decode error'));
        img.src = previewUrl!;
      });
      const mp = ((dims.w * dims.h) / 1_000_000).toFixed(2);
      specs.push(
        {label: 'Resolution', value: `${dims.w} × ${dims.h} px`},
        {label: 'Aspect Ratio', value: formatAspectRatio(dims.w, dims.h)},
        {label: 'Megapixels', value: `${mp} MP`},
      );
    } else if (file.type.startsWith('audio/')) {
      category = 'audio';
      previewUrl = URL.createObjectURL(file);
      const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
      const ctx = new AudioCtx();
      try {
        const decoded = await ctx.decodeAudioData(buffer.slice(0));
        const bitrate = calculateAverageBitrateKbps(file.size, decoded.duration);
        specs.push(
          {label: 'Duration', value: formatDuration(decoded.duration)},
          {label: 'Sample Rate', value: `${decoded.sampleRate} Hz`},
          {label: 'Channels', value: decoded.numberOfChannels === 1 ? '1 (Mono)' : `${decoded.numberOfChannels} (Stereo)`},
          {label: 'Avg Bitrate', value: `${bitrate} kbps`},
        );
      } catch {
        specs.push({label: 'Audio Decode', value: 'Header inspected (PCM decode unsupported for this codec)'});
      } finally {
        await ctx.close().catch(() => undefined);
      }
    } else if (file.type.startsWith('video/')) {
      category = 'video';
      previewUrl = URL.createObjectURL(file);
      const meta = await new Promise<{w: number; h: number; duration: number}>((resolve) => {
        const video = document.createElement('video');
        video.preload = 'metadata';
        video.onloadedmetadata = () =>
          resolve({
            w: video.videoWidth,
            h: video.videoHeight,
            duration: Number.isFinite(video.duration) ? video.duration : 0,
          });
        video.onerror = () => resolve({w: 0, h: 0, duration: 0});
        video.src = previewUrl!;
      });
      if (meta.w > 0 && meta.h > 0) {
        specs.push(
          {label: 'Frame Size', value: `${meta.w} × ${meta.h} px`},
          {label: 'Aspect Ratio', value: formatAspectRatio(meta.w, meta.h)},
        );
      }
      if (meta.duration > 0) {
        specs.push(
          {label: 'Duration', value: formatDuration(meta.duration)},
          {label: 'Avg Bitrate', value: `${calculateAverageBitrateKbps(file.size, meta.duration)} kbps`},
        );
      }
    }

    return {
      filename: file.name,
      sizeBytes: file.size,
      declaredMime: file.type || 'application/octet-stream',
      detectedContainer,
      lastModifiedIso: new Date(file.lastModified).toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
      sha256,
      hexSignature,
      category,
      previewUrl,
      specs,
    };
  } catch (error) {
    throw new Error(logFeatureError('media-inspector', 'inspectLocalMediaFile', error));
  }
}

export async function createInspectorSampleFile(): Promise<File> {
  const canvas = document.createElement('canvas');
  canvas.width = 1920;
  canvas.height = 1080;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 1920, 1080);
    ctx.fillStyle = '#2563eb';
    ctx.fillRect(120, 120, 1680, 840);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 64px sans-serif';
    ctx.fillText('LOCALMEDIA CALIBRATION FRAME', 200, 560);
  }
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
  return new File([blob || new Uint8Array()], 'calibration-1080p.png', {type: 'image/png'});
}
