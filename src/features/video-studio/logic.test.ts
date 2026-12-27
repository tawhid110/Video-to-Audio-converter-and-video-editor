import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVideoFfmpegArgs,
  buildVideoOutputName,
  DEFAULT_VIDEO_OPTIONS,
} from './logic';

test('buildVideoFfmpegArgs generates H.264 MP4 compression command with scale and mute', () => {
  const args = buildVideoFfmpegArgs(
    'in.webm',
    'out.mp4',
    {...DEFAULT_VIDEO_OPTIONS, mode: 'compress', format: 'mp4', crf: 28, resolution: '720', muteAudio: true},
    10,
  );
  assert.ok(args.includes('libx264'));
  assert.ok(args.includes('28'));
  assert.ok(args.includes('-an'));
  assert.ok(args.includes("scale=-2:'min(720,ih)'"));
});

test('buildVideoFfmpegArgs generates Video Cutter trim flags', () => {
  const opts = {...DEFAULT_VIDEO_OPTIONS, mode: 'trim' as const, trimStart: 1.2, trimEnd: 3.7};
  const args = buildVideoFfmpegArgs('clip.mp4', 'cut.mp4', opts, 8);
  assert.equal(args[0], '-ss');
  assert.equal(args[1], '1.20');
  assert.equal(args[4], '-t');
  assert.equal(args[5], '2.50');
  assert.equal(buildVideoOutputName('clip.mp4', opts), 'clip-cut.mp4');
});

test('buildVideoFfmpegArgs generates Video Speed setpts and atempo filters', () => {
  const opts = {...DEFAULT_VIDEO_OPTIONS, mode: 'speed' as const, speed: 2 as const, muteAudio: false};
  const args = buildVideoFfmpegArgs('clip.mp4', 'fast.mp4', opts, 6);
  assert.ok(args.includes('setpts=0.5000*PTS'));
  assert.ok(args.includes('atempo=2.00'));
  assert.equal(buildVideoOutputName('clip.mp4', opts), 'clip-2x.mp4');
});

test('buildVideoFfmpegArgs generates GIF lanczos filtergraph command', () => {
  const args = buildVideoFfmpegArgs(
    'in.mp4',
    'out.gif',
    {...DEFAULT_VIDEO_OPTIONS, mode: 'gif', gifFps: 15, gifWidth: 400, trimStart: 0.5, trimEnd: 2.0},
    5,
  );
  assert.deepEqual(args, [
    '-ss',
    '0.50',
    '-i',
    'in.mp4',
    '-t',
    '1.50',
    '-vf',
    'fps=15,scale=400:-1:flags=lanczos',
    '-loop',
    '0',
    'out.gif',
  ]);
});

test('buildVideoFfmpegArgs generates audio extraction command and matching filename', () => {
  const opts = {...DEFAULT_VIDEO_OPTIONS, mode: 'extract-audio' as const, audioFormat: 'wav' as const};
  const args = buildVideoFfmpegArgs('clip.mp4', 'track.wav', opts, 6);
  assert.deepEqual(args, ['-i', 'clip.mp4', '-vn', '-c:a', 'pcm_s16le', 'track.wav']);
  assert.equal(buildVideoOutputName('clip.mp4', opts), 'clip-audio.wav');
});
