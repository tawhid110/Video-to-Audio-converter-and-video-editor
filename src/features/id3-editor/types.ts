export interface Id3TagForm {
  title: string;
  artist: string;
  album: string;
  year: string;
  track: string;
  genre: string;
  comment: string;
}

export interface CoverArtAsset {
  bytes: Uint8Array;
  mimeType: string;
  previewUrl: string;
  filename: string;
}

export interface TaggedMp3Output {
  blob: Blob;
  url: string;
  filename: string;
  size: number;
  verifiedTags: Partial<Id3TagForm>;
  hasCoverArt: boolean;
}
