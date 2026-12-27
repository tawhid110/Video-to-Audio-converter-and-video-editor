export interface MediaInspectionReport {
  filename: string;
  sizeBytes: number;
  declaredMime: string;
  detectedContainer: string;
  lastModifiedIso: string;
  sha256: string;
  hexSignature: string;
  category: 'image' | 'audio' | 'video' | 'other';
  previewUrl: string | null;
  specs: {label: string; value: string}[];
}
