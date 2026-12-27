import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildImageOutputName,
  calculateOutputDimensions,
  DEFAULT_IMAGE_OPTIONS,
  getImageMimeType,
} from './logic';

test('calculateOutputDimensions preserves aspect ratio for max-width mode', () => {
  const dims = calculateOutputDimensions(4000, 2000, {
    ...DEFAULT_IMAGE_OPTIONS,
    resizeMode: 'max-width',
    targetWidth: 1000,
  });
  assert.deepEqual(dims, {width: 1000, height: 500});
});

test('calculateOutputDimensions swaps axes when rotated 90 or 270 degrees', () => {
  const dims = calculateOutputDimensions(1600, 900, {
    ...DEFAULT_IMAGE_OPTIONS,
    rotation: 90,
  });
  assert.deepEqual(dims, {width: 900, height: 1600});
});

test('calculateOutputDimensions does not upscale in max-width mode', () => {
  const dims = calculateOutputDimensions(800, 600, {
    ...DEFAULT_IMAGE_OPTIONS,
    resizeMode: 'max-width',
    targetWidth: 1920,
  });
  assert.deepEqual(dims, {width: 800, height: 600});
});

test('MIME mapping and output naming align for jpeg, webp, and png', () => {
  assert.equal(getImageMimeType('jpeg'), 'image/jpeg');
  assert.equal(getImageMimeType('webp'), 'image/webp');
  assert.equal(buildImageOutputName('studio-shot.PNG', 'jpeg'), 'studio-shot.jpg');
});
