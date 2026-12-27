import type {ToolId} from '../../app/navigation';
import type {AudioOutputFormat, AudioSpeedFactor} from '../audio-studio';
import type {ImageOutputFormat, ResizeMode} from '../image-studio';
import type {VideoResolutionScale, VideoSpeedFactor, VideoToolMode} from '../video-studio';

export interface ToolLaunchPreset {
  imageFormat?: ImageOutputFormat;
  imageResizeMode?: ResizeMode;
  audioFormat?: AudioOutputFormat;
  audioSpeed?: AudioSpeedFactor;
  audioRingtoneFade?: boolean;
  videoMode?: VideoToolMode;
  videoCrf?: number;
  videoResolution?: VideoResolutionScale;
  videoMuteAudio?: boolean;
  videoSpeed?: VideoSpeedFactor;
}

export type TileIconKey =
  | 'video-to-audio'
  | 'audio-cutter'
  | 'video-cutter'
  | 'video-merger'
  | 'video-converter'
  | 'video-speed'
  | 'video-compressor'
  | 'audio-merger'
  | 'audio-converter'
  | 'audio-speed'
  | 'set-ringtone'
  | 'batch-images'
  | 'video-gif'
  | 'mp3-tags'
  | 'file-inspector';

export interface HubTileItem {
  id: string;
  label: string;
  subtitle?: string;
  toolId: ToolId;
  icon: TileIconKey;
  accentClass: string;
  preset?: ToolLaunchPreset;
}

export interface HubCategorySection {
  id: string;
  title: string;
  items: readonly HubTileItem[];
}

