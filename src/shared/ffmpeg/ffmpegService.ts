import {FFmpeg} from '@ffmpeg/ffmpeg';
import coreURL from '@ffmpeg/core?url';
import wasmURL from '@ffmpeg/core/wasm?url';
import {logFeatureError, logFeatureInfo} from '../utils/logger';

export type FFmpegEngineState = 'idle' | 'loading' | 'ready' | 'error';

export interface FFmpegRunOptions {
  inputName: string;
  inputData: Uint8Array;
  outputName: string;
  args: string[];
  onProgress?: (ratio: number) => void;
  onLog?: (message: string) => void;
}

class FFmpegService {
  private instance: FFmpeg | null = null;
  private loadPromise: Promise<FFmpeg> | null = null;
  private runQueue: Promise<void> = Promise.resolve();
  private state: FFmpegEngineState = 'idle';
  private listeners = new Set<(state: FFmpegEngineState) => void>();
  private active = false;
  private cancelRequested = false;
  private activeListeners = new Set<(active: boolean) => void>();

  getState(): FFmpegEngineState {
    return this.state;
  }

  subscribe(listener: (state: FFmpegEngineState) => void): () => void {
    this.listeners.add(listener);
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  isActive(): boolean {
    return this.active;
  }

  subscribeActive(listener: (active: boolean) => void): () => void {
    this.activeListeners.add(listener);
    listener(this.active);
    return () => this.activeListeners.delete(listener);
  }

  cancelCurrentJob(): boolean {
    if (!this.active || !this.instance) return false;
    this.cancelRequested = true;
    this.instance.terminate();
    this.instance = null;
    this.loadPromise = null;
    this.setState('idle');
    this.setActive(false);
    return true;
  }

  private setActive(active: boolean): void {
    this.active = active;
    this.activeListeners.forEach((listener) => listener(active));
  }

  private setState(next: FFmpegEngineState): void {
    this.state = next;
    this.listeners.forEach((fn) => fn(next));
  }

  async ensureLoaded(onStatus?: (message: string) => void): Promise<FFmpeg> {
    if (this.instance && this.instance.loaded) {
      return this.instance;
    }
    if (this.loadPromise) {
      return this.loadPromise;
    }

    this.setState('loading');
    this.loadPromise = this.initializeCore(onStatus);
    try {
      const ffmpeg = await this.loadPromise;
      this.setState('ready');
      return ffmpeg;
    } catch (error) {
      this.loadPromise = null;
      this.setState('error');
      throw error;
    }
  }

  private async initializeCore(onStatus?: (message: string) => void): Promise<FFmpeg> {
    onStatus?.('Loading the on-device FFmpeg engine (cached for offline use after first load)...');
    const ffmpeg = new FFmpeg();
    try {
      await ffmpeg.load({coreURL, wasmURL});
      this.instance = ffmpeg;
      logFeatureInfo('shared/ffmpegService', 'initializeCore', 'Loaded bundled local FFmpeg core');
      return ffmpeg;
    } catch (error) {
      logFeatureError('shared/ffmpegService', 'initializeCore', error);
      throw error;
    }
  }

  async runMultiInputTranscode(options: {
    inputs: {name: string; data: Uint8Array}[];
    outputName: string;
    args: string[];
    onProgress?: (ratio: number) => void;
    onLog?: (message: string) => void;
  }): Promise<Uint8Array> {
    let resultData: Uint8Array | null = null;
    let caughtError: unknown = null;

    const job = this.runQueue.then(async () => {
      const ffmpeg = await this.ensureLoaded(options.onLog);
      this.cancelRequested = false;
      this.setActive(true);
      const handleProgress = ({progress}: {progress: number}) => {
        const clamped = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
        options.onProgress?.(clamped);
      };
      const handleLog = ({message}: {message: string}) => {
        options.onLog?.(message);
      };

      ffmpeg.on('progress', handleProgress);
      ffmpeg.on('log', handleLog);

      try {
        for (const input of options.inputs) {
          await ffmpeg.writeFile(input.name, input.data);
        }
        const exitCode = await ffmpeg.exec(options.args);
        if (exitCode !== 0) {
          throw new Error(`FFmpeg exited with status code ${exitCode}.`);
        }
        const raw = await ffmpeg.readFile(options.outputName);
        resultData = typeof raw === 'string' ? new TextEncoder().encode(raw) : new Uint8Array(raw);
        options.onProgress?.(1);
      } catch (error) {
        caughtError = this.cancelRequested ? new Error('Processing was cancelled.') : error;
        if (!this.cancelRequested) {
          logFeatureError('shared/ffmpegService', 'runMultiInputTranscode', error);
        }
      } finally {
        ffmpeg.off('progress', handleProgress);
        ffmpeg.off('log', handleLog);
        for (const input of options.inputs) {
          await ffmpeg.deleteFile(input.name).catch(() => undefined);
        }
        await ffmpeg.deleteFile(options.outputName).catch(() => undefined);
        this.setActive(false);
        this.cancelRequested = false;
      }
    });

    this.runQueue = job.catch(() => undefined);
    await job;

    if (caughtError) {
      throw caughtError instanceof Error ? caughtError : new Error(String(caughtError));
    }
    if (!resultData) {
      throw new Error('FFmpeg finished without producing output bytes.');
    }
    return resultData;
  }

  async runTranscode(options: FFmpegRunOptions): Promise<Uint8Array> {
    return this.runMultiInputTranscode({
      inputs: [{name: options.inputName, data: options.inputData}],
      outputName: options.outputName,
      args: options.args,
      onProgress: options.onProgress,
      onLog: options.onLog,
    });
  }
}

export const ffmpegService = new FFmpegService();
