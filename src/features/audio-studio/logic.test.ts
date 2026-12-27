import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAudioFfmpegArgs,
  buildAudioFilterGraph,
  clampTrimRange,
  DEFAULT_AUDIO_OPTIONS,
  encodePcm16Wav,
} from './logic';

test('clampTrimRange enforces valid bounds within track duration', () => {
  assert.deepEqual(clampTrimRange(-2, 10, 4.5), {start: 0, end: 4.5});
  assert.deepEqual(clampTrimRange(2, 1.5, 4.5), {start: 2, end: 2.1});
  assert.deepEqual(clampTrimRange(0.5, 2.5, 4.5), {start: 0.5, end: 2.5});
});

test('buildAudioFilterGraph composes speed, volume, and ringtone fade filters', () => {
  assert.equal(buildAudioFilterGraph(DEFAULT_AUDIO_OPTIONS, 3), null);
  const graph = buildAudioFilterGraph(
    {...DEFAULT_AUDIO_OPTIONS, speed: 1.5, volumePercent: 120, ringtoneFade: true},
    3,
  );
  assert.equal(graph, 'atempo=1.50,volume=1.20,afade=t=in:st=0:d=0.40,afade=t=out:st=1.33:d=0.67');
});

test('buildAudioFfmpegArgs builds accurate trim, speed, and codec flags', () => {
  const args = buildAudioFfmpegArgs(
    'input.wav',
    'output.mp3',
    {...DEFAULT_AUDIO_OPTIONS, format: 'mp3', bitrate: '256k', channels: 'mono', trimStart: 1, trimEnd: 2.5, speed: 1.25},
    5,
  );
  assert.deepEqual(args, [
    '-ss',
    '1.00',
    '-i',
    'input.wav',
    '-t',
    '1.50',
    '-af',
    'atempo=1.25',
    '-vn',
    '-ar',
    '44100',
    '-ac',
    '1',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '256k',
    'output.mp3',
  ]);
});

test('encodePcm16Wav writes valid RIFF/WAVE header and sample payload', () => {
  const left = new Float32Array([0, 0.5, -0.5, 1]);
  const right = new Float32Array([0, -0.5, 0.5, -1]);
  const wav = encodePcm16Wav([left, right], 44100);
  const header = new TextDecoder().decode(wav.slice(0, 4));
  const waveTag = new TextDecoder().decode(wav.slice(8, 12));
  assert.equal(header, 'RIFF');
  assert.equal(waveTag, 'WAVE');
  assert.equal(wav.byteLength, 44 + 4 * 2 * 2);
});
