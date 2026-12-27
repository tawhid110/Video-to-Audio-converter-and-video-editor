import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOutputFilename,
  formatBytes,
  formatDuration,
  formatSavingsDelta,
  stripExtension,
} from './formatters';

test('formatBytes renders exact units with sensible precision', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(1024 * 1024 * 2.5), '2.5 MB');
  assert.equal(formatBytes(-10), '0 B');
});

test('formatDuration renders mm:ss.t tabular timecodes', () => {
  assert.equal(formatDuration(0), '00:00.0');
  assert.equal(formatDuration(3.25), '00:03.3');
  assert.equal(formatDuration(65.4), '01:05.4');
  assert.equal(formatDuration(-5), '00:00.0');
});

test('formatSavingsDelta reports reductions and increases accurately', () => {
  const smaller = formatSavingsDelta(1000, 400);
  assert.equal(smaller.label, '-60%');
  assert.equal(smaller.reduced, true);

  const larger = formatSavingsDelta(1000, 1250);
  assert.equal(larger.label, '+25%');
  assert.equal(larger.reduced, false);
});

test('stripExtension and buildOutputFilename sanitize extensions cleanly', () => {
  assert.equal(stripExtension('photo.raw.png'), 'photo.raw');
  assert.equal(stripExtension('readme'), 'readme');
  assert.equal(buildOutputFilename('track 01.wav', '.MP3', 'trimmed'), 'track 01-trimmed.mp3');
});
