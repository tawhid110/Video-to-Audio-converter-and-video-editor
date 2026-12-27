import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateAverageBitrateKbps,
  detectContainerFromMagicBytes,
  formatAspectRatio,
  formatHexSignature,
} from './logic';

test('detectContainerFromMagicBytes identifies PNG, WAV, MP3, and MP4 signatures', () => {
  assert.equal(detectContainerFromMagicBytes(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a])), 'PNG Image (Portable Network Graphics)');
  assert.equal(
    detectContainerFromMagicBytes(new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x41, 0x56, 0x45])),
    'WAV Audio (RIFF/WAVE)',
  );
  assert.equal(detectContainerFromMagicBytes(new Uint8Array([0x49, 0x44, 0x33, 0x03])), 'MP3 Audio (ID3v2 Tagged)');
  assert.equal(
    detectContainerFromMagicBytes(new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70])),
    'ISO Base Media (MP4 / M4A / MOV)',
  );
});

test('formatAspectRatio simplifies dimensions via GCD', () => {
  assert.equal(formatAspectRatio(1920, 1080), '16:9');
  assert.equal(formatAspectRatio(1600, 1000), '8:5');
  assert.equal(formatAspectRatio(1024, 1024), '1:1');
});

test('calculateAverageBitrateKbps and formatHexSignature return deterministic metrics', () => {
  assert.equal(calculateAverageBitrateKbps(160000, 10), 128);
  assert.equal(formatHexSignature(new Uint8Array([0x89, 0x50, 0x4e, 0x47])), '89 50 4E 47');
});
