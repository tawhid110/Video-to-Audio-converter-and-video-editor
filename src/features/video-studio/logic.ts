import {buildOutputFilename} from '../../shared/utils/formatters';
import type {VideoProcessOptions} from './types';

export const DEFAULT_VIDEO_OPTIONS: VideoProcessOptions = {
  mode: 'compress',
  format: 'mp4',
  crf: 26,
  resolution: '720',
  muteAudio: false,
  speed: 1.5,
  gifFps: 12,
  gifWidth: 480,
  audioFormat: 'mp3',
  trimStart: 0,
  trimEnd: 0,
};

export function getVideoOutputExtension(options: VideoProcessOptions): string {
  if (options.mode === 'gif') return 'gif';
  if (options.mode === 'extract-audio') return options.audioFormat;
  return options.format;
}

export function getVideoOutputMimeType(options: VideoProcessOptions): string {
  if (options.mode === 'gif') return 'image/gif';
  if (options.mode === 'extract-audio') {
    return options.audioFormat === 'wav' ? 'audio/wav' : 'audio/mpeg';
  }
  return options.format === 'webm' ? 'video/webm' : 'video/mp4';
}

export function buildVideoOutputName(originalName: string, options: VideoProcessOptions): string {
  const ext = getVideoOutputExtension(options);
  const suffixMap: Record<VideoProcessOptions['mode'], string> = {
    trim: 'cut',
    compress: 'compressed',
    speed: `${options.speed}x`,
    gif: 'clip',
    'extract-audio': 'audio',
  };
  return buildOutputFilename(originalName, ext, suffixMap[options.mode]);
}

export function buildVideoFfmpegArgs(
  inputName: string,
  outputName: string,
  options: VideoProcessOptions,
  duration: number,
): string[] {
  const args: string[] = [];
  const start = Math.max(0, Number.isFinite(options.trimStart) ? options.trimStart : 0);
  const end = Number.isFinite(options.trimEnd) && options.trimEnd > start ? options.trimEnd : duration;

  if (start > 0) {
    args.push('-ss', start.toFixed(2));
  }
  args.push('-i', inputName);
  if (duration > 0 && end > start && end < duration - 0.05) {
    args.push('-t', Math.max(0.2, end - start).toFixed(2));
  }

  if (options.mode === 'gif') {
    const fps = Math.max(5, Math.min(24, Math.round(options.gifFps)));
    const width = Math.max(160, Math.min(960, Math.round(options.gifWidth)));
    args.push('-vf', `fps=${fps},scale=${width}:-1:flags=lanczos`, '-loop', '0', outputName);
    return args;
  }

  if (options.mode === 'extract-audio') {
    args.push('-vn');
    if (options.audioFormat === 'wav') {
      args.push('-c:a', 'pcm_s16le', outputName);
    } else {
      args.push('-c:a', 'libmp3lame', '-b:a', '192k', outputName);
    }
    return args;
  }

  if (options.mode === 'speed') {
    const factor = Math.max(0.5, Math.min(2.0, options.speed || 1.5));
    const ptsMultiplier = (1 / factor).toFixed(4);
    args.push('-filter:v', `setpts=${ptsMultiplier}*PTS`);
    if (options.muteAudio) {
      args.push('-an');
    } else {
      args.push('-filter:a', `atempo=${factor.toFixed(2)}`);
    }
    if (options.format === 'webm') {
      args.push('-c:v', 'libvpx', '-b:v', '1M');
    } else {
      args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '24', '-pix_fmt', 'yuv420p');
    }
    args.push(outputName);
    return args;
  }

  if (options.mode === 'trim') {
    if (options.format === 'webm') {
      args.push('-c:v', 'libvpx', '-b:v', '1.5M');
      args.push(options.muteAudio ? '-an' : '-c:a', ...(options.muteAudio ? [] : ['libvorbis']));
    } else {
      args.push('-c:v', 'libx264', '-preset', 'veryfast', '-crf', '22', '-pix_fmt', 'yuv420p');
      if (options.muteAudio) {
        args.push('-an');
      } else {
        args.push('-c:a', 'aac', '-b:a', '160k');
      }
    }
    args.push(outputName);
    return args;
  }

  if (options.resolution !== 'original') {
    args.push('-vf', `scale=-2:'min(${options.resolution},ih)'`);
  }

  if (options.format === 'webm') {
    args.push('-c:v', 'libvpx', '-crf', String(Math.max(18, Math.min(40, options.crf))), '-b:v', '1M');
    if (options.muteAudio) {
      args.push('-an');
    } else {
      args.push('-c:a', 'libvorbis');
    }
  } else {
    args.push(
      '-c:v',
      'libx264',
      '-preset',
      'veryfast',
      '-crf',
      String(Math.max(18, Math.min(36, options.crf))),
      '-pix_fmt',
      'yuv420p',
    );
    if (options.muteAudio) {
      args.push('-an');
    } else {
      args.push('-c:a', 'aac', '-b:a', '128k');
    }
  }

  args.push(outputName);
  return args;
}
