import {logFeatureError} from '../../shared/utils/logger';
import {
  buildImageOutputName,
  calculateOutputDimensions,
  getImageMimeType,
} from './logic';
import type {ImageConvertOptions} from './types';

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode image file in browser.'));
    img.src = src;
  });
}

export async function readImageDimensions(file: File): Promise<{width: number; height: number; previewUrl: string}> {
  const previewUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(previewUrl);
    return {width: img.naturalWidth, height: img.naturalHeight, previewUrl};
  } catch (error) {
    URL.revokeObjectURL(previewUrl);
    throw new Error(logFeatureError('image-studio', 'readImageDimensions', error));
  }
}

export async function convertImageFile(
  file: File,
  options: ImageConvertOptions,
): Promise<{blob: Blob; width: number; height: number; filename: string}> {
  const srcUrl = URL.createObjectURL(file);
  try {
    const img = await loadImageElement(srcUrl);
    const {width, height} = calculateOutputDimensions(img.naturalWidth, img.naturalHeight, options);

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('2D Canvas context is unavailable.');
    }

    if (options.format === 'jpeg') {
      ctx.fillStyle = options.backgroundColor;
      ctx.fillRect(0, 0, width, height);
    }

    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate((options.rotation * Math.PI) / 180);

    const rotated = options.rotation === 90 || options.rotation === 270;
    const drawW = rotated ? height : width;
    const drawH = rotated ? width : height;
    ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
    ctx.restore();

    const mimeType = getImageMimeType(options.format);
    const qualityRatio = Math.max(0.1, Math.min(1, options.quality / 100));

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (encoded) => {
          if (!encoded) {
            reject(new Error(`Browser failed to encode ${options.format.toUpperCase()} image.`));
            return;
          }
          resolve(encoded);
        },
        mimeType,
        options.format === 'png' ? undefined : qualityRatio,
      );
    });

    return {
      blob,
      width,
      height,
      filename: buildImageOutputName(file.name, options.format),
    };
  } catch (error) {
    throw new Error(logFeatureError('image-studio', 'convertImageFile', error));
  } finally {
    URL.revokeObjectURL(srcUrl);
  }
}

export async function createSampleImageFiles(): Promise<File[]> {
  const specs = [
    {name: 'architectural-facade.png', w: 1600, h: 1000, bg: ['#0f172a', '#1e3a8a'], accent: '#60a5fa', label: 'ARCHITECTURAL STUDY 01'},
    {name: 'editorial-portrait-frame.png', w: 1200, h: 1500, bg: ['#18181b', '#3f3f46'], accent: '#f59e0b', label: 'STUDIO PORTRAIT 02'},
    {name: 'acoustic-waveform-plate.png', w: 1440, h: 900, bg: ['#064e3b', '#0f172a'], accent: '#34d399', label: 'ACOUSTIC PLATE 03'},
  ];

  const files: File[] = [];
  for (const spec of specs) {
    const canvas = document.createElement('canvas');
    canvas.width = spec.w;
    canvas.height = spec.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    const grad = ctx.createLinearGradient(0, 0, spec.w, spec.h);
    grad.addColorStop(0, spec.bg[0]);
    grad.addColorStop(1, spec.bg[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, spec.w, spec.h);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    for (let x = 80; x < spec.w; x += 80) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, spec.h);
      ctx.stroke();
    }
    for (let y = 80; y < spec.h; y += 80) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(spec.w, y);
      ctx.stroke();
    }

    ctx.fillStyle = spec.accent;
    ctx.globalAlpha = 0.25;
    ctx.beginPath();
    ctx.arc(spec.w * 0.68, spec.h * 0.44, Math.min(spec.w, spec.h) * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 48px sans-serif';
    ctx.fillText(spec.label, 96, spec.h - 140);
    ctx.fillStyle = 'rgba(248,250,252,0.72)';
    ctx.font = '400 28px monospace';
    ctx.fillText(`${spec.w} x ${spec.h} PNG · Offline Studio Sample`, 96, spec.h - 88);

    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'));
    if (blob) {
      files.push(new File([blob], spec.name, {type: 'image/png'}));
    }
  }
  return files;
}
