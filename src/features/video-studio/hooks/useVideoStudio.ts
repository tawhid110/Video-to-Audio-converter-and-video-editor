import {useCallback, useEffect, useRef, useState} from 'react';
import {downloadBlob} from '../../../shared/utils/formatters';
import {logFeatureError} from '../../../shared/utils/logger';
import {usePersistentOptions} from '../../../shared/hooks/usePersistentOptions';
import {beginProcessingJob, getActiveProcessingJobCount, PROCESSING_BUSY_MESSAGE} from '../../../shared/utils/processingJobs';
import {DEFAULT_VIDEO_OPTIONS} from '../logic';
import {generateSampleVideoClip, inspectVideoMetadata, processVideoClip} from '../processor';
import type {VideoLoadedClip, VideoOutputResult, VideoProcessOptions} from '../types';

export function useVideoStudio() {
  const [clip, setClip] = useState<VideoLoadedClip | null>(null);
  const [options, setOptions] = usePersistentOptions<VideoProcessOptions>(
    'localmedia:video-studio-options',
    DEFAULT_VIDEO_OPTIONS,
  );
  const [result, setResult] = useState<VideoOutputResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingSample, setIsGeneratingSample] = useState(false);
  const [progress, setProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const clipRef = useRef<VideoLoadedClip | null>(null);
  const resultRef = useRef<VideoOutputResult | null>(null);
  clipRef.current = clip;
  resultRef.current = result;

  useEffect(() => {
    return () => {
      if (clipRef.current) URL.revokeObjectURL(clipRef.current.objectUrl);
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    };
  }, []);

  const loadFiles = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setErrorMessage(null);
    try {
      const inspected = await inspectVideoMetadata(file);
      if (clipRef.current) URL.revokeObjectURL(clipRef.current.objectUrl);
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
      setClip(inspected);
      setResult(null);
      setOptions((prev) => ({
        ...prev,
        trimStart: 0,
        trimEnd: Number(inspected.duration.toFixed(2)),
      }));
    } catch (error) {
      setErrorMessage(logFeatureError('video-studio', 'loadFiles', error));
    }
  }, []);

  const loadSampleClip = useCallback(async () => {
    setIsGeneratingSample(true);
    setErrorMessage(null);
    try {
      const sampleFile = await generateSampleVideoClip();
      await loadFiles([sampleFile]);
    } catch (error) {
      setErrorMessage(logFeatureError('video-studio', 'loadSampleClip', error));
    } finally {
      setIsGeneratingSample(false);
    }
  }, [loadFiles]);

  const runProcess = useCallback(async () => {
    if (!clip) return;
    if (getActiveProcessingJobCount() > 0) {
      setErrorMessage(PROCESSING_BUSY_MESSAGE);
      return;
    }
    const finishJob = beginProcessingJob();
    setIsProcessing(true);
    setProgress(0);
    setErrorMessage(null);
    setStatusMessage('Initializing FFmpeg WebAssembly engine...');

    try {
      const output = await processVideoClip(clip, options, setProgress, setStatusMessage);
      const url = URL.createObjectURL(output.blob);
      if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
      setResult({
        blob: output.blob,
        url,
        filename: output.filename,
        size: output.blob.size,
        mimeType: output.mimeType,
      });
      setStatusMessage('Export ready');
    } catch (error) {
      setErrorMessage(logFeatureError('video-studio', 'runProcess', error));
    } finally {
      setIsProcessing(false);
      finishJob();
    }
  }, [clip, options]);

  const downloadOutput = useCallback(() => {
    if (!result) return;
    downloadBlob(result.blob, result.filename);
  }, [result]);

  const clearClip = useCallback(() => {
    if (clipRef.current) URL.revokeObjectURL(clipRef.current.objectUrl);
    if (resultRef.current) URL.revokeObjectURL(resultRef.current.url);
    setClip(null);
    setResult(null);
    setProgress(0);
    setStatusMessage('');
    setErrorMessage(null);
  }, []);

  return {
    clip,
    options,
    setOptions,
    result,
    isProcessing,
    isGeneratingSample,
    progress,
    statusMessage,
    errorMessage,
    loadFiles,
    loadSampleClip,
    runProcess,
    downloadOutput,
    clearClip,
  };
}
