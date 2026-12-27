import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildVideoMergeFfmpegArgs,
  calculateTotalVideoDuration,
  moveVideoClip,
} from './logic';

test('moveVideoClip reorders clips safely within bounds', () => {
  assert.deepEqual(moveVideoClip(['c1', 'c2', 'c3'], 2, -1), ['c1', 'c3', 'c2']);
  assert.deepEqual(moveVideoClip(['c1', 'c2', 'c3'], 0, 1), ['c2', 'c1', 'c3']);
  assert.deepEqual(moveVideoClip(['c1', 'c2'], 0, -1), ['c1', 'c2']);
});

test('calculateTotalVideoDuration sums positive finite durations', () => {
  const total = calculateTotalVideoDuration([
    {durationSec: 1.5},
    {durationSec: 2.25},
    {durationSec: Number.NaN},
  ]);
  assert.equal(total, 3.75);
});

test('buildVideoMergeFfmpegArgs builds normalized video-only MP4 concat graph', () => {
  const args = buildVideoMergeFfmpegArgs(['clip_0.webm', 'clip_1.webm'], 'merged.mp4', {
    resolution: '854x480',
    format: 'mp4',
    includeAudio: false,
  });

  assert.ok(args.includes('-filter_complex'));
  const filterIdx = args.indexOf('-filter_complex');
  const filterGraph = args[filterIdx + 1];
  assert.match(filterGraph, /scale=854:480/);
  assert.match(filterGraph, /concat=n=2:v=1:a=0\[v\]/);
  assert.ok(args.includes('-an'));
  assert.equal(args[args.length - 1], 'merged.mp4');
});

test('buildVideoMergeFfmpegArgs supports audio-included WebM concat graph', () => {
  const args = buildVideoMergeFfmpegArgs(['a.mp4', 'b.mp4'], 'merged.webm', {
    resolution: '1280x720',
    format: 'webm',
    includeAudio: true,
  });

  const filterGraph = args[args.indexOf('-filter_complex') + 1];
  assert.match(filterGraph, /concat=n=2:v=1:a=1\[v\]\[a\]/);
  assert.ok(args.includes('[a]'));
  assert.ok(args.includes('libvpx'));
});
