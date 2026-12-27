export type VideoMergeResolution = '1280x720' | '854x480' | '640x360';
export type VideoMergeFormat = 'mp4' | 'webm';

export interface VideoMergeClip {
  id: string;
  file: File;
  previewUrl: string;
  durationSec: number;
  width: number;
  height: number;
}

export interface VideoMergeOptions {
  resolution: VideoMergeResolution;
  format: VideoMergeFormat;
  includeAudio: boolean;
}

export interface VideoMergeResult {
  blob: Blob;
  url: string;
  fileName: string;
  size: number;
  clipCount: number;
  estimatedDurationSec: number;
}
