import React, {Suspense, lazy, useState, useSyncExternalStore} from 'react';
import {ArrowLeft, Moon, Sun} from 'lucide-react';
import {ToolHubView} from '../features/tool-hub';
import type {ToolLaunchPreset} from '../features/tool-hub';
import {OfflineBanner, PWAInstallButton} from '../features/pwa';
import {subscribeToProcessingJobs, getActiveProcessingJobCount} from '../shared/utils/processingJobs';
import {
  applyServiceWorkerUpdate,
  isServiceWorkerUpdateReady,
  subscribeToServiceWorkerUpdate,
} from '../features/pwa/update';
import {logFeatureError} from '../shared/utils/logger';
import {TOOL_NAV_ITEMS, type ToolId} from './navigation';
import {useTheme} from './useTheme';

const AudioMergerView = lazy(() =>
  import('../features/audio-merger').then((module) => ({default: module.AudioMergerView})),
);
const AudioStudioView = lazy(() =>
  import('../features/audio-studio').then((module) => ({default: module.AudioStudioView})),
);
const Id3EditorView = lazy(() =>
  import('../features/id3-editor').then((module) => ({default: module.Id3EditorView})),
);
const ImageStudioView = lazy(() =>
  import('../features/image-studio').then((module) => ({default: module.ImageStudioView})),
);
const MediaInspectorView = lazy(() =>
  import('../features/media-inspector').then((module) => ({default: module.MediaInspectorView})),
);
const VideoMergerView = lazy(() =>
  import('../features/video-merger').then((module) => ({default: module.VideoMergerView})),
);
const VideoStudioView = lazy(() =>
  import('../features/video-studio').then((module) => ({default: module.VideoStudioView})),
);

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
  const activeJobCount = useSyncExternalStore(
    subscribeToProcessingJobs,
    getActiveProcessingJobCount,
    getActiveProcessingJobCount,
  );
  const updateReady = useSyncExternalStore(
    subscribeToServiceWorkerUpdate,
    isServiceWorkerUpdateReady,
    isServiceWorkerUpdateReady,
  );
  const [updateError, setUpdateError] = useState<string | null>(null);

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
                <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" className="h-7 w-7 rounded-lg" />
                <span>Offline Studio</span>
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

      {updateReady && activeJobCount === 0 && (
        <div
          role="status"
          className="mx-auto mt-3 flex max-w-6xl flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-white px-4 py-3 text-xs shadow-sm dark:border-blue-400/20 dark:bg-[#15223b]"
        >
          <div>
            <p className="font-semibold text-slate-800 dark:text-slate-100">An update is ready</p>
            <p className="mt-0.5 text-slate-500 dark:text-slate-400">
              Your work is finished. Reload to use the latest version.
            </p>
            {updateError && <p className="mt-1 text-red-600 dark:text-red-300">{updateError}</p>}
          </div>
          <button
            type="button"
            onClick={async () => {
              setUpdateError(null);
              try {
                await applyServiceWorkerUpdate();
              } catch (error) {
                setUpdateError(logFeatureError('pwa', 'applyUpdate', error));
              }
            }}
            className="rounded-lg bg-blue-600 px-3 py-2 font-semibold text-white transition-colors hover:bg-blue-500"
          >
            Reload to update
          </button>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl px-4 py-3 sm:px-6 sm:py-6">
        <div className={activeView === 'home' ? 'block' : 'hidden'}>
          <ToolHubView onLaunchTool={handleLaunchTool} />
        </div>

        <Suspense
          fallback={
            <div role="status" className="py-8 text-center text-sm text-slate-500">
              Loading tool…
            </div>
          }
        >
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
        </Suspense>
      </main>

      <footer
        className={`mx-auto max-w-6xl px-4 text-center text-xs text-slate-500 dark:text-slate-400 ${
          activeView === 'home' ? 'hidden pb-3 pt-0 sm:block' : 'pb-8 pt-2'
        }`}
      >
        No ads · 100% browser processing · No file uploads · Works offline after assets load
      </footer>

      <OfflineBanner />
    </div>
  );
};

