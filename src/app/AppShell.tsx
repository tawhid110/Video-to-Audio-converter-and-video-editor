import React, {useState} from 'react';
import {ArrowLeft, Moon, Sun} from 'lucide-react';
import {AudioMergerView} from '../features/audio-merger';
import {AudioStudioView} from '../features/audio-studio';
import {Id3EditorView} from '../features/id3-editor';
import {ImageStudioView} from '../features/image-studio';
import {MediaInspectorView} from '../features/media-inspector';
import {OfflineBanner, PWAInstallButton} from '../features/pwa';
import {ToolHubView, type ToolLaunchPreset} from '../features/tool-hub';
import {VideoMergerView} from '../features/video-merger';
import {VideoStudioView} from '../features/video-studio';
import {TOOL_NAV_ITEMS, type ToolId} from './navigation';
import {useTheme} from './useTheme';

type ActiveView = 'home' | ToolId;

interface LaunchState {
  preset?: ToolLaunchPreset;
  token: number;
}

export const AppShell: React.FC = () => {
  const [activeView, setActiveView] = useState<ActiveView>('home');
  const [visitedTools, setVisitedTools] = useState<Set<ToolId>>(() => new Set<ToolId>());
  const [launchState, setLaunchState] = useState<LaunchState>({token: 0});
  const {theme, toggleTheme} = useTheme();

  const currentNav = TOOL_NAV_ITEMS.find((item) => item.id === activeView);
  const topBarItems = TOOL_NAV_ITEMS.filter((item) => item.showInTopBar);

  const handleLaunchTool = (toolId: ToolId, preset?: ToolLaunchPreset) => {
    setActiveView(toolId);
    setVisitedTools((prev) => {
      if (prev.has(toolId)) return prev;
      const next = new Set(prev);
      next.add(toolId);
      return next;
    });
    if (preset) {
      setLaunchState((prev) => ({preset, token: prev.token + 1}));
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  };

  return (
    <div className="min-h-screen bg-[#f2f6fc] text-slate-900 dark:bg-[#0b1221] dark:text-slate-100">
      <header className="sticky top-0 z-30 border-b border-blue-200/70 bg-[#f2f6fc]/90 backdrop-blur-md dark:border-blue-400/10 dark:bg-[#0b1221]/90">
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            {activeView === 'home' ? (
              <a
                href="#top"
                onClick={(event) => {
                  event.preventDefault();
                  setActiveView('home');
                }}
                className="flex items-center gap-2.5 text-base font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 dark:text-white"
              >
                <img src="/icon.svg" alt="" className="h-7 w-7 rounded-lg" />
                <span>LocalMedia</span>
              </a>
            ) : (
              <div className="flex min-w-0 items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setActiveView('home')}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-blue-200/80 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-50 whitespace-nowrap shrink-0 dark:border-blue-400/15 dark:bg-[#15223b] dark:text-sky-300 dark:hover:bg-[#1b2c4e]"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  All Tools
                </button>
                <span className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                  {currentNav?.breadcrumb}
                </span>
              </div>
            )}
          </div>

          {activeView !== 'home' && (
            <nav
              aria-label="Quick tool navigation"
              className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-300"
            >
              {topBarItems.map((item) => {
                const active = activeView === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-current={active ? 'page' : undefined}
                    onClick={() => handleLaunchTool(item.id)}
                    className={`py-1 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-blue-600 underline decoration-2 underline-offset-8 dark:text-sky-400'
                        : 'hover:text-blue-600 dark:hover:text-sky-300'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>
          )}

          <div className="flex items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-blue-200/80 bg-white text-slate-700 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:border-blue-400/15 dark:bg-[#15223b] dark:text-sky-300 dark:hover:bg-[#1b2c4e] shrink-0"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6 sm:py-6">
        <div className={activeView === 'home' ? 'block' : 'hidden'}>
          <ToolHubView onLaunchTool={handleLaunchTool} />
        </div>

        {visitedTools.has('images') && (
          <div className={activeView === 'images' ? 'block' : 'hidden'}>
            <ImageStudioView
              preset={{
                format: launchState.preset?.imageFormat,
                resizeMode: launchState.preset?.imageResizeMode,
                token: launchState.token,
              }}
            />
          </div>
        )}

        {visitedTools.has('audio') && (
          <div className={activeView === 'audio' ? 'block' : 'hidden'}>
            <AudioStudioView
              preset={{
                format: launchState.preset?.audioFormat,
                speed: launchState.preset?.audioSpeed,
                ringtoneFade: launchState.preset?.audioRingtoneFade,
                token: launchState.token,
              }}
            />
          </div>
        )}

        {visitedTools.has('audio-merger') && (
          <div className={activeView === 'audio-merger' ? 'block' : 'hidden'}>
            <AudioMergerView />
          </div>
        )}

        {visitedTools.has('video') && (
          <div className={activeView === 'video' ? 'block' : 'hidden'}>
            <VideoStudioView
              preset={{
                mode: launchState.preset?.videoMode,
                crf: launchState.preset?.videoCrf,
                resolution: launchState.preset?.videoResolution,
                muteAudio: launchState.preset?.videoMuteAudio,
                speed: launchState.preset?.videoSpeed,
                token: launchState.token,
              }}
            />
          </div>
        )}

        {visitedTools.has('video-merger') && (
          <div className={activeView === 'video-merger' ? 'block' : 'hidden'}>
            <VideoMergerView />
          </div>
        )}

        {visitedTools.has('id3') && (
          <div className={activeView === 'id3' ? 'block' : 'hidden'}>
            <Id3EditorView />
          </div>
        )}

        {visitedTools.has('inspector') && (
          <div className={activeView === 'inspector' ? 'block' : 'hidden'}>
            <MediaInspectorView />
          </div>
        )}
      </main>

      <footer
        className={`mx-auto max-w-6xl px-4 text-center text-xs text-slate-500 dark:text-slate-400 ${
          activeView === 'home' ? 'hidden pb-3 pt-0 sm:block' : 'pb-8 pt-2'
        }`}
      >
        100% client-side browser processing · Zero file uploads · Works offline
      </footer>

      <OfflineBanner />
    </div>
  );
};

