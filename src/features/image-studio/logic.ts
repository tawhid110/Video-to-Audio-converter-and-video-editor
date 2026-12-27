import {buildOutputFilename} from '../../shared/utils/formatters';
import type {
  ImageBatchSummary,
  ImageConvertOptions,
  ImageOutputFormat,
  ImageQueueItem,
} from './types';

export const DEFAULT_IMAGE_OPTIONS: ImageConvertOptions = {
  format: 'webp',
  quality: 82,
  resizeMode: 'original',
  targetWidth: 1920,
  targetHeight: 1080,
  rotation: 0,
  backgroundColor: '#ffffff',
};

export function getImageMimeType(format: ImageOutputFormat): string {
  switch (format) {
    case 'jpeg':
      return 'image/jpeg';
    case 'png':
      return 'image/png';
    case 'webp':
    default:
      return 'image/webp';
  }
}

export function getImageExtension(format: ImageOutputFormat): string {
  return format === 'jpeg' ? 'jpg' : format;
}

export function calculateOutputDimensions(
  sourceWidth: number,
  sourceHeight: number,
  options: ImageConvertOptions,
): {width: number; height: number} {
  const safeW = Math.max(1, Math.round(sourceWidth));
  const safeH = Math.max(1, Math.round(sourceHeight));
  const rotated = options.rotation === 90 || options.rotation === 270;
  const orientedW = rotated ? safeH : safeW;
  const orientedH = rotated ? safeW : safeH;

  if (options.resizeMode === 'max-width') {
    const maxW = Math.max(16, Math.round(options.targetWidth || orientedW));
    if (orientedW <= maxW) {
      return {width: orientedW, height: orientedH};
    }
    const ratio = maxW / orientedW;
    return {
      width: maxW,
      height: Math.max(1, Math.round(orientedH * ratio)),
    };
  }

  if (options.resizeMode === 'exact') {
    return {
      width: Math.max(16, Math.round(options.targetWidth || orientedW)),
      height: Math.max(16, Math.round(options.targetHeight || orientedH)),
    };
  }

  return {width: orientedW, height: orientedH};
}

export function buildImageOutputName(originalName: string, format: ImageOutputFormat): string {
  return buildOutputFilename(originalName, getImageExtension(format));
}

export function summarizeImageBatch(items: readonly ImageQueueItem[]): ImageBatchSummary {
  let doneCount = 0;
  let totalOriginalBytes = 0;
  let totalOutputBytes = 0;

  for (const item of items) {
    totalOriginalBytes += item.file.size;
    if (item.status === 'done' && item.outputBlob) {
      doneCount += 1;
      totalOutputBytes += item.outputBlob.size;
    }
  }

  return {
    totalCount: items.length,
    doneCount,
    totalOriginalBytes,
    totalOutputBytes,
  };
}
