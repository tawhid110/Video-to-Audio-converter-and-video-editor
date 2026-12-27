import React from 'react';
import {
  AudioLines,
  BellRing,
  Clapperboard,
  Disc3,
  FastForward,
  FileSearch,
  Film,
  Gauge,
  Image as ImageIcon,
  Layers,
  ListPlus,
  Minimize2,
  Scissors,
  ScissorsLineDashed,
  Sparkles,
} from 'lucide-react';
import {HERO_PRIMARY_TILE, HERO_SIDE_TILES, HUB_SECTIONS} from '../catalog';
import type {HubTileItem, TileIconKey, ToolLaunchPreset} from '../types';
import type {ToolId} from '../../../app/navigation';

interface ToolHubViewProps {
  onLaunchTool: (toolId: ToolId, preset?: ToolLaunchPreset) => void;
}

const TILE_ICONS: Record<TileIconKey, React.ComponentType<{className?: string}>> = {
  'video-to-audio': Clapperboard,
  'audio-cutter': Scissors,
  'video-cutter': ScissorsLineDashed,
  'video-merger': Layers,
  'video-converter': Film,
  'video-speed': FastForward,
  'video-compressor': Minimize2,
  'audio-merger': ListPlus,
  'audio-converter': AudioLines,
  'audio-speed': Gauge,
  'set-ringtone': BellRing,
  'batch-images': ImageIcon,
  'video-gif': Sparkles,
  'mp3-tags': Disc3,
  'file-inspector': FileSearch,
};

export const ToolHubView: React.FC<ToolHubViewProps> = ({onLaunchTool}) => {
  const handleSelect = (tile: HubTileItem) => {
    onLaunchTool(tile.toolId, tile.preset);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-2.5 sm:space-y-4" data-testid="tool-hub-view">
      <section aria-label="Featured tools" className="grid grid-cols-[1.35fr_1fr] gap-2 sm:gap-4">
        <button
          type="button"
          onClick={() => handleSelect(HERO_PRIMARY_TILE)}
          aria-label={`${HERO_PRIMARY_TILE.label}: ${HERO_PRIMARY_TILE.subtitle}`}
          className="group flex min-h-[104px] flex-col items-center justify-center rounded-[24px] bg-gradient-to-br from-emerald-500 via-teal-500 to-blue-600 px-3 py-2 text-center text-white shadow-lg shadow-blue-950/25 transition-transform active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 sm:min-h-[148px] sm:rounded-[28px]"
        >
          <span className="flex items-center gap-1.5 rounded-xl bg-white/15 p-2 ring-1 ring-white/25 sm:gap-2 sm:rounded-2xl sm:p-3">
            <Clapperboard className="h-6 w-6 sm:h-9 sm:w-9" strokeWidth={1.9} aria-hidden="true" />
            <AudioLines className="h-5 w-5 text-emerald-50 sm:h-7 sm:w-7" strokeWidth={2} aria-hidden="true" />
          </span>
          <span className="mt-2 text-sm font-bold sm:mt-3 sm:text-xl">{HERO_PRIMARY_TILE.label}</span>
          <span className="mt-0.5 hidden text-[11px] font-medium text-emerald-50/90 sm:block">
            Extract MP3 or WAV locally
          </span>
        </button>

        <div className="grid grid-rows-2 gap-2">
          {HERO_SIDE_TILES.map((tile) => {
            const Icon = TILE_ICONS[tile.icon];
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => handleSelect(tile)}
                className="group flex min-h-[48px] flex-col items-center justify-center rounded-[18px] border border-blue-200/70 bg-white px-2 py-1.5 text-center transition-colors hover:border-emerald-400 hover:bg-emerald-50/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-blue-300/10 dark:bg-[#252744] dark:hover:border-emerald-400/40 dark:hover:bg-[#2b3150] sm:min-h-[70px] sm:rounded-[22px]"
              >
                <Icon className={`h-5 w-5 transition-transform group-hover:scale-105 sm:h-7 sm:w-7 ${tile.accentClass}`} aria-hidden="true" />
                <span className="mt-0.5 text-[10px] font-semibold text-slate-800 dark:text-slate-100 sm:mt-1 sm:text-sm">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {HUB_SECTIONS.map((section) => (
        <section key={section.id} aria-labelledby={`hub-section-${section.id}`} className="space-y-1 sm:space-y-2">
          <h2
            id={`hub-section-${section.id}`}
            className="text-xs font-bold tracking-[0.05em] text-slate-800 dark:text-white sm:text-base"
          >
            {section.title}
          </h2>

          <div className="grid grid-cols-4 gap-x-2 gap-y-1 sm:gap-4">
            {section.items.map((tile) => {
              const Icon = TILE_ICONS[tile.icon];
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleSelect(tile)}
                  className="group flex min-w-0 flex-col items-center text-center focus-visible:outline-none"
                >
                  <span className="flex aspect-square w-full max-w-[64px] items-center justify-center rounded-[18px] border border-blue-200/70 bg-white transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-emerald-400 group-hover:bg-emerald-50/60 group-focus-visible:ring-2 group-focus-visible:ring-emerald-500 dark:border-blue-300/10 dark:bg-[#252744] dark:group-hover:border-emerald-400/40 dark:group-hover:bg-[#2b3150] sm:max-w-[88px] sm:rounded-[24px]">
                    <Icon className={`h-5 w-5 transition-transform duration-150 group-hover:scale-110 sm:h-7 sm:w-7 ${tile.accentClass}`} aria-hidden="true" />
                  </span>
                  <span className="mt-0.5 max-w-full text-[10px] font-medium leading-tight text-slate-700 group-hover:text-blue-700 dark:text-slate-200 dark:group-hover:text-emerald-300 sm:mt-1.5 sm:text-sm">
                    {tile.label}
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      ))}
    </div>
  );
};
