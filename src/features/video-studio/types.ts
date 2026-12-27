export type VideoToolMode = 'trim' | 'compress' | 'speed' | 'gif' | 'extract-audio';

export type VideoContainerFormat = 'mp4' | 'webm';

export type VideoResolutionScale = 'original' | '1080' | '720' | '480';

export type ExtractedAudioFormat = 'mp3' | 'wav';

export type VideoSpeedFactor = 0.5 | 0.75 | 1.25 | 1.5 | 2;

export interface VideoProcessOptions {
  mode: VideoToolMode;
  format: VideoContainerFormat;
  crf: number;
  resolution: VideoResolutionScale;
  muteAudio: boolean;
  speed: VideoSpeedFactor;
  gifFps: number;
  gifWidth: number;
  audioFormat: ExtractedAudioFormat;
  trimStart: number;
  trimEnd: number;
}

export interface VideoLoadedClip {
  file: File;
  objectUrl: string;
  duration: number;
  width: number;
  height: number;
}

export interface VideoOutputResult {
  blob: Blob;
  url: string;
  filename: string;
  size: number;
  mimeType: string;
}
