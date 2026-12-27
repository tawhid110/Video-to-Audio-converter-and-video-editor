export type ToolId =
  | 'images'
  | 'audio'
  | 'audio-merger'
  | 'video'
  | 'video-merger'
  | 'id3'
  | 'inspector';

export interface ToolNavItem {
  id: ToolId;
  label: string;
  breadcrumb: string;
  engine: string;
  showInTopBar?: boolean;
}

export const TOOL_NAV_ITEMS: readonly ToolNavItem[] = [
  {
    id: 'video',
    label: 'Video Studio',
    breadcrumb: 'Video Studio',
    engine: 'FFmpeg WASM',
    showInTopBar: true,
  },
  {
    id: 'video-merger',
    label: 'Video Merger',
    breadcrumb: 'Video Merger',
    engine: 'FFmpeg WASM',
  },
  {
    id: 'audio',
    label: 'Audio Studio',
    breadcrumb: 'Audio Studio',
    engine: 'Web Audio · FFmpeg',
    showInTopBar: true,
  },
  {
    id: 'audio-merger',
    label: 'Audio Merger',
    breadcrumb: 'Audio Merger',
    engine: 'Web Audio · FFmpeg',
  },
  {
    id: 'images',
    label: 'Images',
    breadcrumb: 'Batch Image Studio',
    engine: 'Canvas · JSZip',
    showInTopBar: true,
  },
  {
    id: 'id3',
    label: 'MP3 Tags',
    breadcrumb: 'MP3 Tag & Cover Art Editor',
    engine: 'ID3v2.3 Writer',
    showInTopBar: true,
  },
  {
    id: 'inspector',
    label: 'Inspector',
    breadcrumb: 'Media Inspector',
    engine: 'Binary · SHA-256',
    showInTopBar: true,
  },
];

