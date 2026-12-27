import test from 'node:test';
import assert from 'node:assert/strict';
import {calculateMergedDuration, encodeStereoWavBytes, moveItemInList} from './logic';

test('moveItemInList reorders tracks cleanly and guards boundaries', () => {
  assert.deepEqual(moveItemInList(['a', 'b', 'c'], 0, 1), ['b', 'a', 'c']);
  assert.deepEqual(moveItemInList(['a', 'b', 'c'], 2, -1), ['a', 'c', 'b']);
  assert.deepEqual(moveItemInList(['a', 'b'], 0, -1), ['a', 'b']);
});

test('calculateMergedDuration sums track lengths plus inter-track gaps', () => {
  assert.equal(calculateMergedDuration([], 0.5), 0);
  assert.equal(calculateMergedDuration([2.0, 2.5], 0), 4.5);
  assert.equal(calculateMergedDuration([2.0, 2.5, 1.0], 0.5), 6.5);
});

test('encodeStereoWavBytes emits valid stereo PCM-16 RIFF WAV payload', () => {
  const bytes = encodeStereoWavBytes(new Float32Array([0, 0.5]), new Float32Array([0, -0.5]), 44100);
  assert.equal(bytes.byteLength, 44 + 8);
  assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), 'RIFF');
  assert.equal(new TextDecoder().decode(bytes.slice(8, 12)), 'WAVE');
});
