import type {Id3TagForm} from './types';

export const EMPTY_ID3_TAGS: Id3TagForm = {
  title: '',
  artist: '',
  album: '',
  year: '',
  track: '',
  genre: '',
  comment: '',
};

export const GENRE_SUGGESTIONS = [
  'Electronic',
  'Ambient',
  'Jazz',
  'Indie',
  'Classical',
  'Hip-Hop',
  'Podcast',
  'Soundtrack',
  'Lo-Fi',
  'Rock',
];

function decodeSyncsafeInt(b0: number, b1: number, b2: number, b3: number): number {
  return ((b0 & 0x7f) << 21) | ((b1 & 0x7f) << 14) | ((b2 & 0x7f) << 7) | (b3 & 0x7f);
}

function decodeUint32BE(b0: number, b1: number, b2: number, b3: number): number {
  return ((b0 << 24) >>> 0) + (b1 << 16) + (b2 << 8) + b3;
}

function decodeTextFrame(payload: Uint8Array): string {
  if (payload.length <= 1) return '';
  const encoding = payload[0];
  const body = payload.subarray(1);
  if (encoding === 1 || encoding === 2) {
    const decoder = new TextDecoder(encoding === 2 ? 'utf-16be' : 'utf-16');
    return decoder.decode(body).replace(/\0+$/g, '').trim();
  }
  const decoder = new TextDecoder(encoding === 3 ? 'utf-8' : 'iso-8859-1');
  return decoder.decode(body).replace(/\0+$/g, '').trim();
}

export interface ParsedId3Result {
  tags: Partial<Id3TagForm>;
  coverArtBytes?: Uint8Array;
  coverArtMime?: string;
}

export function parseId3v2Tags(bytes: Uint8Array): ParsedId3Result {
  const tags: Partial<Id3TagForm> = {};
  if (bytes.length < 10) return {tags};
  if (bytes[0] !== 0x49 || bytes[1] !== 0x44 || bytes[2] !== 0x33) {
    return {tags};
  }

  const versionMajor = bytes[3];
  const tagSize = decodeSyncsafeInt(bytes[6], bytes[7], bytes[8], bytes[9]);
  const limit = Math.min(bytes.length, 10 + tagSize);
  let offset = 10;
  let coverArtBytes: Uint8Array | undefined;
  let coverArtMime: string | undefined;

  while (offset + 10 <= limit) {
    const id = String.fromCharCode(bytes[offset], bytes[offset + 1], bytes[offset + 2], bytes[offset + 3]);
    if (!/^[A-Z0-9]{4}$/.test(id)) break;

    const frameSize =
      versionMajor === 4
        ? decodeSyncsafeInt(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7])
        : decodeUint32BE(bytes[offset + 4], bytes[offset + 5], bytes[offset + 6], bytes[offset + 7]);

    if (frameSize <= 0 || offset + 10 + frameSize > limit) break;
    const payload = bytes.subarray(offset + 10, offset + 10 + frameSize);

    if (id === 'TIT2') tags.title = decodeTextFrame(payload);
    if (id === 'TPE1') tags.artist = decodeTextFrame(payload);
    if (id === 'TALB') tags.album = decodeTextFrame(payload);
    if (id === 'TYER' || id === 'TDRC') tags.year = decodeTextFrame(payload).slice(0, 4);
    if (id === 'TRCK') tags.track = decodeTextFrame(payload);
    if (id === 'TCON') tags.genre = decodeTextFrame(payload);

    if (id === 'COMM' && payload.length > 5) {
      const encoding = payload[0];
      let cursor = 4;
      if (encoding === 1 || encoding === 2) {
        while (cursor + 1 < payload.length && !(payload[cursor] === 0 && payload[cursor + 1] === 0)) {
          cursor += 2;
        }
        cursor += 2;
      } else {
        while (cursor < payload.length && payload[cursor] !== 0) cursor += 1;
        cursor += 1;
      }
      if (cursor < payload.length) {
        const textBytes = new Uint8Array(1 + (payload.length - cursor));
        textBytes[0] = encoding;
        textBytes.set(payload.subarray(cursor), 1);
        tags.comment = decodeTextFrame(textBytes);
      }
    }

    if (id === 'APIC' && payload.length > 4) {
      const encoding = payload[0];
      let cursor = 1;
      while (cursor < payload.length && payload[cursor] !== 0) cursor += 1;
      coverArtMime = new TextDecoder('iso-8859-1').decode(payload.subarray(1, cursor)) || 'image/jpeg';
      cursor += 2; // null byte + picture type
      if (encoding === 1 || encoding === 2) {
        while (cursor + 1 < payload.length && !(payload[cursor] === 0 && payload[cursor + 1] === 0)) {
          cursor += 2;
        }
        cursor += 2;
      } else {
        while (cursor < payload.length && payload[cursor] !== 0) cursor += 1;
        cursor += 1;
      }
      if (cursor < payload.length) {
        coverArtBytes = payload.slice(cursor);
      }
    }

    offset += 10 + frameSize;
  }

  return {tags, coverArtBytes, coverArtMime};
}

export function validateId3Form(form: Id3TagForm): string | null {
  const year = form.year.trim();
  if (year && !/^\d{4}$/.test(year)) {
    return 'Release year must be a 4-digit year (e.g. 2026).';
  }
  return null;
}

export function createMinimalValidMp3Bytes(frameCount = 48): Uint8Array {
  // Valid MPEG-1 Layer III 128kbps 44.1kHz Stereo silent frames (417 bytes each)
  const frameSize = 417;
  const output = new Uint8Array(frameCount * frameSize);
  for (let i = 0; i < frameCount; i += 1) {
    const start = i * frameSize;
    output[start] = 0xff;
    output[start + 1] = 0xfb;
    output[start + 2] = 0x90;
    output[start + 3] = 0x00;
  }
  return output;
}
