import {useCallback, useEffect, useRef, useState} from 'react';
import {downloadBlob} from '../../../shared/utils/formatters';
import {logFeatureError} from '../../../shared/utils/logger';
import {usePersistentOptions} from '../../../shared/hooks/usePersistentOptions';
import {beginProcessingJob, getActiveProcessingJobCount, PROCESSING_BUSY_MESSAGE} from '../../../shared/utils/processingJobs';
import {moveVideoClip} from '../logic';
import {
  createSampleMergeVideoClips,
  inspectMergeVideoFile,
  mergeVideoClips,
} from '../processor';
import type {VideoMergeClip, VideoMergeOptions, VideoMergeResult} from '../types';

const DEFAULT_OPTIONS: VideoMergeOptions = {
  resolution: '854x480',
  format: 'mp4',
  includeAudio: false,
};

export function useVideoMerger() {
  const [clips, setClips] = useState<VideoMergeClip[]>([]);
  const [options, setOptions] = usePersistentOptions<VideoMergeOptions>(
    'localmedia:video-merger-options',
    DEFAULT_OPTIONS,
  );
  const [result, setResult] = useState<VideoMergeResult | null>(null);
  const [isMerging, setIsMerging] = useState(false);
  const [isGeneratingSamples, setIsGeneratingSamples] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const clipsRef = useRef<VideoMergeClip[]>(clips);
  clipsRef.current = clips;
  const resultRef = useRef<VideoMergeResult | null>(result);
  resultRef.current = result;

  useEffect(() => {
    return () => {
      clipsRef.current.forEach((clip) => URL.revokeObjectURL(clip.previewUrl));
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    };
  }, []);

  const addFiles = useCallback(async (files: File[]) => {
    const videoFiles = files.filter(
      (file) => file.type.startsWith('video/') || /\.(mp4|webm|mov|mkv|avi)$/i.test(file.name),
    );
    if (videoFiles.length === 0) {
      setErrorMessage('Please select MP4, WebM, MOV, or MKV video files.');
      return;
    }

    setErrorMessage(null);
    try {
      const inspected: VideoMergeClip[] = [];
      for (const file of videoFiles) {
        inspected.push(await inspectMergeVideoFile(file));
      }
      setClips((prev) => [...prev, ...inspected]);
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return null;
      });
    } catch (error) {
      logFeatureError('video-merger', 'addFiles', error);
      setErrorMessage(error instanceof Error ? error.message : 'Unable to read video files.');
    }
  }, []);

  const loadSampleClips = useCallback(async () => {
    setIsGeneratingSamples(true);
    setErrorMessage(null);
    try {
      const samples = await createSampleMergeVideoClips();
      await addFiles(samples);
    } catch (error) {
      logFeatureError('video-merger', 'loadSampleClips', error);
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to generate sample video clips.',
      );
    } finally {
      setIsGeneratingSamples(false);
    }
  }, [addFiles]);

  const moveClip = useCallback((index: number, direction: -1 | 1) => {
    setClips((prev) => moveVideoClip(prev, index, direction));
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  const removeClip = useCallback((id: string) => {
    setClips((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((item) => item.id !== id);
    });
    setResult((prev) => {
      if (prev) URL.revokeObjectURL(prev.url);
      return null;
    });
  }, []);

  const clearAll = useCallback(() => {
    clipsRef.current.forEach((clip) => URL.revokeObjectURL(clip.previewUrl));
    if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    setClips([]);
    setResult(null);
    setProgress(0);
    setStatusMessage('');
    setErrorMessage(null);
  }, []);

  const runMerge = useCallback(async () => {
    if (clipsRef.current.length < 2) {
      setErrorMessage('Add at least 2 video clips to merge.');
      return;
    }
    if (getActiveProcessingJobCount() > 0) {
      setErrorMessage(PROCESSING_BUSY_MESSAGE);
      return;
    }

    const finishJob = beginProcessingJob();
    setIsMerging(true);
    setProgress(0);
    setErrorMessage(null);

    try {
      const merged = await mergeVideoClips(clipsRef.current, options, {
        onProgress: setProgress,
        onStatus: setStatusMessage,
      });
      setResult((prev) => {
        if (prev) URL.revokeObjectURL(prev.url);
        return merged;
      });
      setStatusMessage('Merged video ready for download.');
    } catch (error) {
      logFeatureError('video-merger', 'runMerge', error);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Video merge failed. Try disabling audio or matching clips.',
      );
    } finally {
      setIsMerging(false);
      finishJob();
    }
  }, [options]);

  const downloadMerged = useCallback(() => {
    if (!resultRef.current) return;
    downloadBlob(resultRef.current.blob, resultRef.current.fileName);
  }, []);

  return {
    clips,
    options,
    setOptions,
    result,
    isMerging,
    isGeneratingSamples,
    progress,
    statusMessage,
    errorMessage,
    addFiles,
    loadSampleClips,
    moveClip,
    removeClip,
    clearAll,
    runMerge,
    downloadMerged,
  };
}
