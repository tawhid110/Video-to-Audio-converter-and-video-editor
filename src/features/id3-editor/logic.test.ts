import test from 'node:test';
import assert from 'node:assert/strict';
import {ID3Writer} from 'browser-id3-writer';
import {
  createMinimalValidMp3Bytes,
  EMPTY_ID3_TAGS,
  parseId3v2Tags,
  validateId3Form,
} from './logic';

test('validateId3Form rejects malformed years and accepts empty or 4-digit years', () => {
  assert.equal(validateId3Form({...EMPTY_ID3_TAGS, year: ''}), null);
  assert.equal(validateId3Form({...EMPTY_ID3_TAGS, year: '2026'}), null);
  assert.ok(validateId3Form({...EMPTY_ID3_TAGS, year: '26'}) !== null);
});

test('browser-id3-writer round-trips cleanly with parseId3v2Tags', () => {
  const rawMp3 = createMinimalValidMp3Bytes(10);
  const writer = new ID3Writer(rawMp3.buffer);
  writer
    .setFrame('TIT2', 'Midnight Tape')
    .setFrame('TPE1', ['LocalMedia Studio'])
    .setFrame('TALB', 'Offline Sessions')
    .setFrame('TYER', 2026)
    .setFrame('TRCK', '1/8')
    .setFrame('TCON', ['Ambient'])
    .setFrame('COMM', {description: '', text: 'Mastered locally'});

  const tagged = new Uint8Array(writer.addTag());
  const parsed = parseId3v2Tags(tagged);

  assert.equal(parsed.tags.title, 'Midnight Tape');
  assert.equal(parsed.tags.artist, 'LocalMedia Studio');
  assert.equal(parsed.tags.album, 'Offline Sessions');
  assert.equal(parsed.tags.year, '2026');
  assert.equal(parsed.tags.track, '1/8');
  assert.equal(parsed.tags.genre, 'Ambient');
  assert.equal(parsed.tags.comment, 'Mastered locally');
});
