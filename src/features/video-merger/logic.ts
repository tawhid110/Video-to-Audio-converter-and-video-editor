import type {VideoMergeOptions, VideoMergeResolution} from './types';

export function moveVideoClip<T>(items: T[], index: number, direction: -1 | 1): T[] {
  const targetIndex = index + direction;
  if (index < 0 || index >= items.length || targetIndex < 0 || targetIndex >= items.length) {
    return items;
  }
  const next = [...items];
  const [moved] = next.splice(index, 1);
  next.splice(targetIndex, 0, moved);
  return next;
}

export function calculateTotalVideoDuration(clips: {durationSec: number}[]): number {
  return clips.reduce((sum, clip) => sum + (Number.isFinite(clip.durationSec) ? Math.max(0, clip.durationSec) : 0), 0);
}

export function parseResolutionDimensions(resolution: VideoMergeResolution): {
  width: number;
  height: number;
} {
  const [wStr, hStr] = resolution.split('x');
  return {
    width: Number(wStr) || 854,
    height: Number(hStr) || 480,
  };
}

export function buildVideoMergeFfmpegArgs(
  inputNames: string[],
  outputName: string,
  options: VideoMergeOptions,
): string[] {
  if (inputNames.length < 2) {
    throw new Error('At least two video clips are required to merge.');
  }

  const {width, height} = parseResolutionDimensions(options.resolution);
  const inputArgs: string[] = [];
  const filterSteps: string[] = [];
  const concatInputs: string[] = [];

  inputNames.forEach((name, idx) => {
    inputArgs.push('-i', name);
    filterSteps.push(
      `[${idx}:v]scale=${width}:${height}:force_original_aspect_ratio=decrease,pad=${width}:${height}:(ow-iw)/2:(oh-ih)/2,setsar=1,fps=30[v${idx}]`,
    );
    if (options.includeAudio) {
      concatInputs.push(`[v${idx}][${idx}:a]`);
    } else {
      concatInputs.push(`[v${idx}]`);
    }
  });

  if (options.includeAudio) {
    filterSteps.push(`${concatInputs.join('')}concat=n=${inputNames.length}:v=1:a=1[v][a]`);
  } else {
    filterSteps.push(`${concatInputs.join('')}concat=n=${inputNames.length}:v=1:a=0[v]`);
  }

  const codecArgs =
    options.format === 'mp4'
      ? [
          '-c:v',
          'libx264',
          '-preset',
          'veryfast',
          '-crf',
          '24',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          ...(options.includeAudio ? ['-c:a', 'aac', '-b:a', '192k'] : ['-an']),
        ]
      : [
          '-c:v',
          'libvpx',
          '-b:v',
          '1200k',
          ...(options.includeAudio ? ['-c:a', 'libvorbis'] : ['-an']),
        ];

  const mapArgs = options.includeAudio ? ['-map', '[v]', '-map', '[a]'] : ['-map', '[v]'];

  return [...inputArgs, '-filter_complex', filterSteps.join(';'), ...mapArgs, ...codecArgs, outputName];
}
