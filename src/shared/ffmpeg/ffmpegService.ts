import {FFmpeg} from '@ffmpeg/ffmpeg';
import {toBlobURL} from '@ffmpeg/util';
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

const CORE_CANDIDATES = [
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.13.0/dist/esm',
  'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm',
];

class FFmpegService {
  private instance: FFmpeg | null = null;
  private loadPromise: Promise<FFmpeg> | null = null;
  private runQueue: Promise<void> = Promise.resolve();
  private state: FFmpegEngineState = 'idle';
  private listeners = new Set<(state: FFmpegEngineState) => void>();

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
    let lastError: unknown;
    for (const baseURL of CORE_CANDIDATES) {
      try {
        onStatus?.('Downloading FFmpeg WebAssembly engine (cached offline after first run)...');
        const ffmpeg = new FFmpeg();
        const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
        const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
        await ffmpeg.load({coreURL, wasmURL});
        this.instance = ffmpeg;
        logFeatureInfo('shared/ffmpegService', 'initializeCore', `Loaded core from ${baseURL}`);
        return ffmpeg;
      } catch (error) {
        lastError = error;
        logFeatureError('shared/ffmpegService', 'initializeCore', error);
      }
    }
    throw new Error(
      `Unable to load FFmpeg WASM core. Connect once to cache the engine offline. (${
        lastError instanceof Error ? lastError.message : String(lastError)
      })`,
    );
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
        caughtError = error;
        logFeatureError('shared/ffmpegService', 'runMultiInputTranscode', error);
      } finally {
        ffmpeg.off('progress', handleProgress);
        ffmpeg.off('log', handleLog);
        for (const input of options.inputs) {
          await ffmpeg.deleteFile(input.name).catch(() => undefined);
        }
        await ffmpeg.deleteFile(options.outputName).catch(() => undefined);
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
