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
    <div className="mx-auto w-full max-w-4xl space-y-8 sm:space-y-10" data-testid="tool-hub-view">
      {/* Top Bento Hero Row matching screenshot proportions in rich cobalt & ocean blue */}
      <section aria-label="Featured tools" className="grid grid-cols-[1.55fr_1fr] gap-3.5 sm:gap-5">
        <button
          type="button"
          onClick={() => handleSelect(HERO_PRIMARY_TILE)}
          className="group relative flex min-h-[212px] sm:min-h-[260px] flex-col items-center justify-center overflow-hidden rounded-[28px] bg-gradient-to-br from-[#3b82f6] via-[#2563eb] to-[#0284c7] p-6 text-center text-white shadow-lg shadow-blue-950/35 transition-transform duration-150 hover:scale-[1.01] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -bottom-10 h-44 w-44 rounded-full bg-sky-300/25 blur-2xl"
          />
          <div className="relative flex flex-col items-center">
            <div className="flex items-center gap-2 rounded-2xl bg-white/15 p-3.5 ring-1 ring-white/25 backdrop-blur-xs">
              <Clapperboard className="h-9 w-9 sm:h-11 sm:w-11 text-white" strokeWidth={1.9} />
              <AudioLines className="h-7 w-7 sm:h-9 sm:w-9 text-sky-100" strokeWidth={2} />
            </div>
            <span className="mt-4 text-lg sm:text-2xl font-bold tracking-[-0.015em] text-white">
              {HERO_PRIMARY_TILE.label}
            </span>
            {HERO_PRIMARY_TILE.subtitle && (
              <span className="mt-1 hidden sm:block text-xs font-medium text-blue-100/90">
                {HERO_PRIMARY_TILE.subtitle}
              </span>
            )}
          </div>
        </button>

        <div className="grid grid-rows-2 gap-3.5 sm:gap-5">
          {HERO_SIDE_TILES.map((tile) => {
            const Icon = TILE_ICONS[tile.icon];
            return (
              <button
                key={tile.id}
                type="button"
                onClick={() => handleSelect(tile)}
                className="group flex min-h-[99px] sm:min-h-[120px] flex-col items-center justify-center rounded-[24px] border border-blue-200/70 bg-white px-3 py-4 text-center transition-all duration-150 hover:border-blue-400 hover:bg-blue-50/70 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-blue-400/12 dark:bg-[#15223b] dark:hover:border-blue-400/30 dark:hover:bg-[#1a2b4b]"
              >
                <Icon className={`h-7 w-7 sm:h-8 sm:w-8 ${tile.accentClass} transition-transform duration-150 group-hover:scale-105`} />
                <span className="mt-2.5 text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                  {tile.label}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Categorized 4-column squircle tile sections */}
      {HUB_SECTIONS.map((section) => (
        <section key={section.id} aria-labelledby={`hub-section-${section.id}`} className="space-y-4">
          <h2
            id={`hub-section-${section.id}`}
            className="text-base sm:text-lg font-bold tracking-[0.04em] text-slate-900 dark:text-white"
          >
            {section.title}
          </h2>

          <div className="grid grid-cols-4 gap-3 sm:gap-5">
            {section.items.map((tile) => {
              const Icon = TILE_ICONS[tile.icon];
              return (
                <button
                  key={tile.id}
                  type="button"
                  onClick={() => handleSelect(tile)}
                  className="group flex flex-col items-center text-center focus-visible:outline-none"
                >
                  <div className="flex aspect-square w-full max-w-[112px] items-center justify-center rounded-[24px] sm:rounded-[28px] border border-blue-200/70 bg-white transition-all duration-150 group-hover:-translate-y-0.5 group-hover:border-blue-400 group-hover:bg-blue-50/70 group-active:scale-[0.97] group-focus-visible:ring-2 group-focus-visible:ring-blue-500 dark:border-blue-400/12 dark:bg-[#15223b] dark:group-hover:border-blue-400/35 dark:group-hover:bg-[#1b2c4e]">
                    <Icon className={`h-7 w-7 sm:h-8 sm:w-8 ${tile.accentClass} transition-transform duration-150 group-hover:scale-105`} />
                  </div>
                  <span className="mt-2.5 text-xs sm:text-sm font-medium leading-snug text-slate-700 group-hover:text-blue-700 dark:text-slate-200 dark:group-hover:text-sky-300">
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
