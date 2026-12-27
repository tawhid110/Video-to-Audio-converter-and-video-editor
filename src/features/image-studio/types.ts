export type ImageOutputFormat = 'webp' | 'jpeg' | 'png';

export type ResizeMode = 'original' | 'max-width' | 'exact';

export type RotationDegrees = 0 | 90 | 180 | 270;

export interface ImageConvertOptions {
  format: ImageOutputFormat;
  quality: number;
  resizeMode: ResizeMode;
  targetWidth: number;
  targetHeight: number;
  rotation: RotationDegrees;
  backgroundColor: string;
}

export type ImageItemStatus = 'ready' | 'processing' | 'done' | 'error';

export interface ImageQueueItem {
  id: string;
  file: File;
  previewUrl: string;
  originalWidth: number;
  originalHeight: number;
  status: ImageItemStatus;
  outputBlob?: Blob;
  outputUrl?: string;
  outputFilename?: string;
  outputWidth?: number;
  outputHeight?: number;
  errorMessage?: string;
}

export interface ImageBatchSummary {
  totalCount: number;
  doneCount: number;
  totalOriginalBytes: number;
  totalOutputBytes: number;
}
