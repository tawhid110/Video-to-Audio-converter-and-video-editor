import {useCallback, useEffect, useRef, useState} from 'react';
import {downloadBlob} from '../../../shared/utils/formatters';
import {logFeatureError} from '../../../shared/utils/logger';
import {usePersistentOptions} from '../../../shared/hooks/usePersistentOptions';
import {beginProcessingJob, getActiveProcessingJobCount, PROCESSING_BUSY_MESSAGE} from '../../../shared/utils/processingJobs';
import {clampTrimRange, DEFAULT_AUDIO_OPTIONS} from '../logic';
import {analyzeAudioFile, convertAudioTrack, createSampleAudioFile} from '../processor';
import type {AudioConvertOptions, AudioLoadedTrack, AudioOutputResult} from '../types';

export function useAudioStudio() {
  const [track, setTrack] = useState<AudioLoadedTrack | null>(null);
  const [options, setOptions] = usePersistentOptions<AudioConvertOptions>(
    'localmedia:audio-studio-options',
    DEFAULT_AUDIO_OPTIONS,
  );
  const [result, setResult] = useState<AudioOutputResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const trackRef = useRef<AudioLoadedTrack | null>(null);
  const resultRef = useRef<AudioOutputResult | null>(null);
  trackRef.current = track;
  resultRef.current = result;

  useEffect(() => {
    return () => {
      if (trackRef.current) URL.revokeObjectURL(trackRef.current.objectUrl);
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    };
  }, []);

  const loadFiles = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setErrorMessage(null);
    try {
      const analyzed = await analyzeAudioFile(file);
      if (trackRef.current) URL.revokeObjectURL(trackRef.current.objectUrl);
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
      setTrack(analyzed);
      setResult(null);
      setOptions((prev) => ({
        ...prev,
        trimStart: 0,
        trimEnd: Number(analyzed.duration.toFixed(2)),
      }));
    } catch (error) {
      setErrorMessage(logFeatureError('audio-studio', 'loadFiles', error));
    }
  }, []);

  const loadSampleAudio = useCallback(async () => {
    const sample = createSampleAudioFile();
    await loadFiles([sample]);
  }, [loadFiles]);

  const updateTrim = useCallback(
    (nextStart: number, nextEnd: number) => {
      if (!track) return;
      const clamped = clampTrimRange(nextStart, nextEnd, track.duration);
      setOptions((prev) => ({...prev, trimStart: clamped.start, trimEnd: clamped.end}));
    },
    [track],
  );

  const convert = useCallback(async () => {
    if (!track) return;
    if (getActiveProcessingJobCount() > 0) {
      setErrorMessage(PROCESSING_BUSY_MESSAGE);
      return;
    }
    const finishJob = beginProcessingJob();
    setIsProcessing(true);
    setProgress(0);
    setErrorMessage(null);
    setStatusMessage('Preparing audio pipeline...');

    try {
      const converted = await convertAudioTrack(track, options, setProgress, setStatusMessage);
      const url = URL.createObjectURL(converted.blob);
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
      setResult({
        blob: converted.blob,
        url,
        filename: converted.filename,
        size: converted.blob.size,
        format: options.format,
        durationSec: converted.durationSec,
      });
      setStatusMessage('Conversion complete');
    } catch (error) {
      setErrorMessage(logFeatureError('audio-studio', 'convert', error));
    } finally {
      setIsProcessing(false);
      finishJob();
    }
  }, [track, options]);

  const downloadResult = useCallback(() => {
    if (!result) return;
    downloadBlob(result.blob, result.filename);
  }, [result]);

  const clearTrack = useCallback(() => {
    if (trackRef.current) URL.revokeObjectURL(trackRef.current.objectUrl);
    if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    setTrack(null);
    setResult(null);
    setProgress(0);
    setStatusMessage('');
    setErrorMessage(null);
  }, []);

  return {
    track,
    options,
    setOptions,
    result,
    isProcessing,
    progress,
    statusMessage,
    errorMessage,
    loadFiles,
    loadSampleAudio,
    updateTrim,
    convert,
    downloadResult,
    clearTrack,
  };
}
