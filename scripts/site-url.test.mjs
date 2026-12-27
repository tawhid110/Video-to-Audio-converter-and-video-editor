import assert from 'node:assert/strict';
import test from 'node:test';
import {getPublicSiteUrl} from './site-url.mjs';

test('normalizes a public URL and preserves a hosting subpath', () => {
  assert.equal(
    getPublicSiteUrl('https://offline-studio.example/tools/'),
    'https://offline-studio.example/tools/',
  );
});

test('requires HTTPS for public sites and rejects query strings', () => {
  assert.throws(() => getPublicSiteUrl('http://offline-studio.example/'), /must use HTTPS/);
  assert.throws(() => getPublicSiteUrl('https://offline-studio.example/?ref=share'), /must not include/);
});

test('allows an HTTP localhost URL for local verification', () => {
  assert.equal(getPublicSiteUrl('http://localhost:3000/'), 'http://localhost:3000/');
});
