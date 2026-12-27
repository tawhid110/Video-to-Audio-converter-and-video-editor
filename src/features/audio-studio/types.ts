export type AudioOutputFormat = 'mp3' | 'wav' | 'ogg' | 'm4a' | 'flac';

export type AudioBitrate = '128k' | '192k' | '256k' | '320k';

export type AudioSampleRate = 44100 | 48000;

export type AudioChannelLayout = 'stereo' | 'mono';

export type AudioSpeedFactor = 0.5 | 0.75 | 1 | 1.25 | 1.5 | 2;

export interface AudioConvertOptions {
  format: AudioOutputFormat;
  bitrate: AudioBitrate;
  sampleRate: AudioSampleRate;
  channels: AudioChannelLayout;
  trimStart: number;
  trimEnd: number;
  speed: AudioSpeedFactor;
  volumePercent: number;
  ringtoneFade: boolean;
}

export interface AudioLoadedTrack {
  file: File;
  objectUrl: string;
  duration: number;
  sampleRate: number;
  channels: number;
  peaks: number[];
}

export interface AudioOutputResult {
  blob: Blob;
  url: string;
  filename: string;
  size: number;
  format: AudioOutputFormat;
  durationSec: number;
}
