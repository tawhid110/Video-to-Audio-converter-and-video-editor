export function detectContainerFromMagicBytes(bytes: Uint8Array): string {
  if (bytes.length < 4) return 'Unknown binary';

  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'PNG Image (Portable Network Graphics)';
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'JPEG Image (JFIF / EXIF)';
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46
  ) {
    const fourcc = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
    if (fourcc === 'WEBP') return 'WebP Image (RIFF/WEBP)';
    if (fourcc === 'WAVE') return 'WAV Audio (RIFF/WAVE)';
    if (fourcc === 'AVI ') return 'AVI Video (RIFF/AVI)';
    return `RIFF Container (${fourcc.trim()})`;
  }
  if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
    return 'GIF Image (87a / 89a)';
  }
  if (bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    return 'MP3 Audio (ID3v2 Tagged)';
  }
  if (bytes[0] === 0xff && (bytes[1] & 0xe0) === 0xe0) {
    return 'MP3 Audio (MPEG Frame Sync)';
  }
  if (bytes[0] === 0x4f && bytes[1] === 0x67 && bytes[2] === 0x67 && bytes[3] === 0x53) {
    return 'Ogg Container (Vorbis / Opus)';
  }
  if (bytes[0] === 0x66 && bytes[1] === 0x4c && bytes[2] === 0x61 && bytes[3] === 0x43) {
    return 'FLAC Lossless Audio';
  }
  if (bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3) {
    return 'WebM / Matroska Container (EBML)';
  }
  if (bytes.length >= 8 && bytes[4] === 0x66 && bytes[5] === 0x74 && bytes[6] === 0x79 && bytes[7] === 0x70) {
    return 'ISO Base Media (MP4 / M4A / MOV)';
  }
  return 'Unrecognized binary container';
}

export function formatAspectRatio(width: number, height: number): string {
  const w = Math.max(1, Math.round(width));
  const h = Math.max(1, Math.round(height));
  let a = w;
  let b = h;
  while (b !== 0) {
    const temp = b;
    b = a % b;
    a = temp;
  }
  return `${w / a}:${h / a}`;
}

export function calculateAverageBitrateKbps(sizeBytes: number, durationSeconds: number): number {
  if (!Number.isFinite(sizeBytes) || !Number.isFinite(durationSeconds) || durationSeconds <= 0) {
    return 0;
  }
  return Math.round((sizeBytes * 8) / (durationSeconds * 1000));
}

export function formatHexSignature(bytes: Uint8Array, length = 16): string {
  return Array.from(bytes.slice(0, length))
    .map((b) => b.toString(16).padStart(2, '0').toUpperCase())
    .join(' ');
}
