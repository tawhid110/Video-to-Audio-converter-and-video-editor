import type {HubCategorySection, HubTileItem} from './types';

export const HERO_PRIMARY_TILE: HubTileItem = {
  id: 'hero-video-to-audio',
  label: 'Video to Audio',
  subtitle: 'Extract MP3 or WAV locally',
  toolId: 'video',
  icon: 'video-to-audio',
  accentClass: 'text-white',
  preset: {
    videoMode: 'extract-audio',
  },
};

export const HERO_SIDE_TILES: readonly HubTileItem[] = [
  {
    id: 'hero-audio-cutter',
    label: 'Audio Cutter',
    toolId: 'audio',
    icon: 'audio-cutter',
    accentClass: 'text-emerald-600 dark:text-emerald-300',
    preset: {
      audioFormat: 'mp3',
      audioSpeed: 1,
      audioRingtoneFade: false,
    },
  },
  {
    id: 'hero-video-cutter',
    label: 'Video Cutter',
    toolId: 'video',
    icon: 'video-cutter',
    accentClass: 'text-sky-600 dark:text-sky-300',
    preset: {
      videoMode: 'trim',
    },
  },
];

export const HUB_SECTIONS: readonly HubCategorySection[] = [
  {
    id: 'video',
    title: 'VIDEO',
    items: [
      {
        id: 'video-merger',
        label: 'Video Merger',
        toolId: 'video-merger',
        icon: 'video-merger',
        accentClass: 'text-blue-600 dark:text-blue-300',
      },
      {
        id: 'video-converter',
        label: 'Video Converter',
        toolId: 'video',
        icon: 'video-converter',
        accentClass: 'text-emerald-600 dark:text-emerald-300',
        preset: {
          videoMode: 'compress',
          videoCrf: 24,
          videoResolution: 'original',
          videoMuteAudio: false,
        },
      },
      {
        id: 'video-speed',
        label: 'Video Speed',
        toolId: 'video',
        icon: 'video-speed',
        accentClass: 'text-sky-600 dark:text-sky-300',
        preset: {
          videoMode: 'speed',
          videoSpeed: 1.5,
        },
      },
      {
        id: 'video-compressor',
        label: 'Video Compressor',
        toolId: 'video',
        icon: 'video-compressor',
        accentClass: 'text-blue-600 dark:text-blue-300',
        preset: {
          videoMode: 'compress',
          videoCrf: 28,
          videoResolution: '720',
          videoMuteAudio: false,
        },
      },
    ],
  },
  {
    id: 'audio',
    title: 'AUDIO',
    items: [
      {
        id: 'audio-merger',
        label: 'Audio Merger',
        toolId: 'audio-merger',
        icon: 'audio-merger',
        accentClass: 'text-emerald-600 dark:text-emerald-300',
      },
      {
        id: 'audio-converter',
        label: 'Audio Converter',
        toolId: 'audio',
        icon: 'audio-converter',
        accentClass: 'text-sky-600 dark:text-sky-300',
        preset: {
          audioFormat: 'mp3',
          audioSpeed: 1,
          audioRingtoneFade: false,
        },
      },
      {
        id: 'audio-speed',
        label: 'Audio Speed',
        toolId: 'audio',
        icon: 'audio-speed',
        accentClass: 'text-blue-600 dark:text-blue-300',
        preset: {
          audioFormat: 'wav',
          audioSpeed: 1.25,
          audioRingtoneFade: false,
        },
      },
      {
        id: 'set-ringtone',
        label: 'Set Ringtone',
        toolId: 'audio',
        icon: 'set-ringtone',
        accentClass: 'text-emerald-600 dark:text-emerald-300',
        preset: {
          audioFormat: 'mp3',
          audioSpeed: 1,
          audioRingtoneFade: true,
        },
      },
    ],
  },
  {
    id: 'images-extra',
    title: 'IMAGES & EXTRA',
    items: [
      {
        id: 'batch-images',
        label: 'Batch Images',
        toolId: 'images',
        icon: 'batch-images',
        accentClass: 'text-sky-600 dark:text-sky-300',
        preset: {
          imageFormat: 'webp',
          imageResizeMode: 'original',
        },
      },
      {
        id: 'video-gif',
        label: 'Video to GIF',
        toolId: 'video',
        icon: 'video-gif',
        accentClass: 'text-emerald-600 dark:text-emerald-300',
        preset: {
          videoMode: 'gif',
        },
      },
      {
        id: 'mp3-tag-editor',
        label: 'MP3 Tag Editor',
        toolId: 'id3',
        icon: 'mp3-tags',
        accentClass: 'text-blue-600 dark:text-blue-300',
      },
      {
        id: 'file-inspector',
        label: 'Media Inspector',
        toolId: 'inspector',
        icon: 'file-inspector',
        accentClass: 'text-sky-600 dark:text-sky-300',
      },
    ],
  },
];

