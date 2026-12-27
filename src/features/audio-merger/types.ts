export type AudioMergeFormat = 'wav' | 'mp3';

export interface AudioMergeTrack {
  id: string;
  file: File;
  duration: number;
  sampleRate: number;
  channels: number;
}

export interface AudioMergeOptions {
  format: AudioMergeFormat;
  gapSeconds: number;
  outputName: string;
}

export interface AudioMergeResult {
  blob: Blob;
  url: string;
  filename: string;
  size: number;
  durationSec: number;
  format: AudioMergeFormat;
}
