import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {downloadBlob} from '../../../shared/utils/formatters';
import {logFeatureError} from '../../../shared/utils/logger';
import {usePersistentOptions} from '../../../shared/hooks/usePersistentOptions';
import {beginProcessingJob, getActiveProcessingJobCount, PROCESSING_BUSY_MESSAGE} from '../../../shared/utils/processingJobs';
import {calculateMergedDuration, moveItemInList} from '../logic';
import {createSampleMergeAudioFiles, inspectMergeAudioFile, mergeAudioTracks} from '../processor';
import type {AudioMergeOptions, AudioMergeResult, AudioMergeTrack} from '../types';

export function useAudioMerger() {
  const [tracks, setTracks] = useState<AudioMergeTrack[]>([]);
  const [options, setOptions] = usePersistentOptions<AudioMergeOptions>(
    'localmedia:audio-merger-options',
    {format: 'wav', gapSeconds: 0, outputName: 'merged-audio'},
  );
  const [result, setResult] = useState<AudioMergeResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const resultRef = useRef<AudioMergeResult | null>(null);
  resultRef.current = result;

  useEffect(() => {
    return () => {
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    };
  }, []);

  const addFiles = useCallback(async (files: File[]) => {
    setErrorMessage(null);
    const valid = files.filter((f) => f.type.startsWith('audio/'));
    if (valid.length === 0) {
      setErrorMessage('Select valid audio files (WAV, MP3, OGG, M4A, or FLAC).');
      return;
    }

    const next: AudioMergeTrack[] = [];
    for (const file of valid) {
      try {
        next.push(await inspectMergeAudioFile(file));
      } catch (error) {
        setErrorMessage(logFeatureError('audio-merger', 'addFiles', error));
      }
    }
    setTracks((prev) => [...prev, ...next]);
  }, []);

  const loadSampleTracks = useCallback(async () => {
    await addFiles(createSampleMergeAudioFiles());
  }, [addFiles]);

  const moveTrack = useCallback((index: number, delta: -1 | 1) => {
    setTracks((prev) => moveItemInList(prev, index, delta));
  }, []);

  const removeTrack = useCallback((id: string) => {
    setTracks((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearTracks = useCallback(() => {
    setTracks([]);
    if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    setResult(null);
    setErrorMessage(null);
  }, []);

  const mergeAll = useCallback(async () => {
    if (tracks.length < 2) {
      setErrorMessage('Add at least 2 tracks to merge.');
      return;
    }
    if (getActiveProcessingJobCount() > 0) {
      setErrorMessage(PROCESSING_BUSY_MESSAGE);
      return;
    }
    const finishJob = beginProcessingJob();
    setIsProcessing(true);
    setProgress(0);
    setErrorMessage(null);
    try {
      const merged = await mergeAudioTracks(tracks, options, setProgress, setStatusMessage);
      const url = URL.createObjectURL(merged.blob);
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
      setResult({
        blob: merged.blob,
        url,
        filename: merged.filename,
        size: merged.blob.size,
        durationSec: merged.durationSec,
        format: options.format,
      });
    } catch (error) {
      setErrorMessage(logFeatureError('audio-merger', 'mergeAll', error));
    } finally {
      setIsProcessing(false);
      finishJob();
    }
  }, [tracks, options]);

  const downloadMerged = useCallback(() => {
    if (!result) return;
    downloadBlob(result.blob, result.filename);
  }, [result]);

  const totalDuration = useMemo(
    () => calculateMergedDuration(tracks.map((t) => t.duration), options.gapSeconds),
    [tracks, options.gapSeconds],
  );

  return {
    tracks,
    options,
    setOptions,
    result,
    totalDuration,
    isProcessing,
    progress,
    statusMessage,
    errorMessage,
    addFiles,
    loadSampleTracks,
    moveTrack,
    removeTrack,
    clearTracks,
    mergeAll,
    downloadMerged,
  };
}
