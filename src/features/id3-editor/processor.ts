import {ID3Writer} from 'browser-id3-writer';
import {buildOutputFilename} from '../../shared/utils/formatters';
import {logFeatureError} from '../../shared/utils/logger';
import {createMinimalValidMp3Bytes, parseId3v2Tags} from './logic';
import type {CoverArtAsset, Id3TagForm} from './types';

const IMAGE_TYPE_COVER_FRONT = 3;

export async function readMp3FileTags(file: File): Promise<{
  tags: Partial<Id3TagForm>;
  coverArt: CoverArtAsset | null;
}> {
  try {
    const buffer = await file.arrayBuffer();
    const parsed = parseId3v2Tags(new Uint8Array(buffer));
    let coverArt: CoverArtAsset | null = null;
    if (parsed.coverArtBytes && parsed.coverArtBytes.byteLength > 0) {
      const mimeType = parsed.coverArtMime || 'image/jpeg';
      const blob = new Blob([parsed.coverArtBytes.slice().buffer], {type: mimeType});
      coverArt = {
        bytes: parsed.coverArtBytes,
        mimeType,
        previewUrl: URL.createObjectURL(blob),
        filename: 'embedded-cover.jpg',
      };
    }
    return {tags: parsed.tags, coverArt};
  } catch (error) {
    throw new Error(logFeatureError('id3-editor', 'readMp3FileTags', error));
  }
}

export async function writeId3TagsToMp3(
  file: File,
  form: Id3TagForm,
  coverArt: CoverArtAsset | null,
): Promise<{
  blob: Blob;
  filename: string;
  verifiedTags: Partial<Id3TagForm>;
  hasCoverArt: boolean;
}> {
  try {
    const rawBuffer = await file.arrayBuffer();
    const writer = new ID3Writer(rawBuffer);

    if (form.title.trim()) writer.setFrame('TIT2', form.title.trim());
    if (form.artist.trim()) {
      const artists = form.artist
        .split(',')
        .map((entry) => entry.trim())
        .filter(Boolean);
      if (artists.length > 0) writer.setFrame('TPE1', artists);
    }
    if (form.album.trim()) writer.setFrame('TALB', form.album.trim());
    if (form.year.trim()) {
      const numericYear = Number.parseInt(form.year.trim(), 10);
      if (Number.isFinite(numericYear)) writer.setFrame('TYER', numericYear);
    }
    if (form.track.trim()) writer.setFrame('TRCK', form.track.trim());
    if (form.genre.trim()) writer.setFrame('TCON', [form.genre.trim()]);
    if (form.comment.trim()) {
      writer.setFrame('COMM', {description: 'Offline Studio', text: form.comment.trim()});
    }
    if (coverArt && coverArt.bytes.byteLength > 0) {
      writer.setFrame('APIC', {
        type: IMAGE_TYPE_COVER_FRONT,
        data: coverArt.bytes.buffer.slice(
          coverArt.bytes.byteOffset,
          coverArt.bytes.byteOffset + coverArt.bytes.byteLength,
        ),
        description: 'Front cover',
      });
    }

    const taggedBuffer = writer.addTag();
    const verified = parseId3v2Tags(new Uint8Array(taggedBuffer));
    const blob = new Blob([taggedBuffer], {type: 'audio/mpeg'});
    const filename = buildOutputFilename(file.name, 'mp3', 'tagged');

    return {
      blob,
      filename,
      verifiedTags: verified.tags,
      hasCoverArt: Boolean(verified.coverArtBytes && verified.coverArtBytes.byteLength > 0),
    };
  } catch (error) {
    throw new Error(logFeatureError('id3-editor', 'writeId3TagsToMp3', error));
  }
}

export async function createSampleMp3AndCover(): Promise<{mp3File: File; coverFile: File}> {
  const mp3Bytes = createMinimalValidMp3Bytes(64);
  const writer = new ID3Writer(mp3Bytes.buffer);
  writer
    .setFrame('TIT2', 'Untitled Studio Sketch')
    .setFrame('TPE1', ['Offline Studio'])
    .setFrame('TALB', 'Field Recordings Vol. 1')
    .setFrame('TYER', 2026)
    .setFrame('TCON', ['Ambient']);
  const taggedBytes = writer.addTag();
  const mp3File = new File([taggedBytes], 'studio-sketch.mp3', {type: 'audio/mpeg'});

  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 600, 600);
    grad.addColorStop(0, '#0f172a');
    grad.addColorStop(1, '#1d4ed8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 600, 600);
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.22)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(300, 300, 170, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 32px sans-serif';
    ctx.fillText('LOCALMEDIA', 64, 500);
    ctx.fillStyle = '#93c5fd';
    ctx.font = '500 20px monospace';
    ctx.fillText('OFFLINE MASTER · 2026', 64, 536);
  }
  const coverBlob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
  const coverFile = new File([coverBlob || new Uint8Array()], 'album-cover.jpg', {type: 'image/jpeg'});

  return {mp3File, coverFile};
}
