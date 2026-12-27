import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {downloadBlob} from '../../../shared/utils/formatters';
import {logFeatureError} from '../../../shared/utils/logger';
import {usePersistentOptions} from '../../../shared/hooks/usePersistentOptions';
import {beginProcessingJob, getActiveProcessingJobCount, PROCESSING_BUSY_MESSAGE} from '../../../shared/utils/processingJobs';
import {exportEntriesAsZip} from '../../../shared/utils/zipExporter';
import {DEFAULT_IMAGE_OPTIONS, summarizeImageBatch} from '../logic';
import {convertImageFile, createSampleImageFiles, readImageDimensions} from '../processor';
import type {ImageConvertOptions, ImageQueueItem} from '../types';

export function useImageStudio() {
  const [items, setItems] = useState<ImageQueueItem[]>([]);
  const [options, setOptions] = usePersistentOptions<ImageConvertOptions>(
    'localmedia:image-studio-options',
    DEFAULT_IMAGE_OPTIONS,
  );
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingSamples, setIsGeneratingSamples] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const itemsRef = useRef<ImageQueueItem[]>([]);
  itemsRef.current = items;

  useEffect(() => {
    return () => {
      for (const item of itemsRef.current) {
        URL.revokeObjectURL(item.previewUrl);
        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
      }
    };
  }, []);

  const addFiles = useCallback(async (files: File[]) => {
    setErrorMessage(null);
    const validFiles = files.filter((file) => file.type.startsWith('image/'));
    if (validFiles.length === 0) {
      setErrorMessage('Select valid image files (PNG, JPEG, WebP, GIF, or AVIF).');
      return;
    }

    const nextItems: ImageQueueItem[] = [];
    for (const file of validFiles) {
      try {
        const meta = await readImageDimensions(file);
        nextItems.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
          file,
          previewUrl: meta.previewUrl,
          originalWidth: meta.width,
          originalHeight: meta.height,
          status: 'ready',
        });
      } catch (error) {
        setErrorMessage(logFeatureError('image-studio', 'addFiles', error));
      }
    }

    setItems((prev) => [...prev, ...nextItems]);
  }, []);

  const loadSamplePack = useCallback(async () => {
    setIsGeneratingSamples(true);
    setErrorMessage(null);
    try {
      const sampleFiles = await createSampleImageFiles();
      await addFiles(sampleFiles);
    } catch (error) {
      setErrorMessage(logFeatureError('image-studio', 'loadSamplePack', error));
    } finally {
      setIsGeneratingSamples(false);
    }
  }, [addFiles]);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => {
      const target = prev.find((item) => item.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
        if (target.outputUrl) URL.revokeObjectURL(target.outputUrl);
      }
      return prev.filter((item) => item.id !== id);
    });
  }, []);

  const clearAll = useCallback(() => {
    setItems((prev) => {
      for (const item of prev) {
        URL.revokeObjectURL(item.previewUrl);
        if (item.outputUrl) URL.revokeObjectURL(item.outputUrl);
      }
      return [];
    });
    setErrorMessage(null);
  }, []);

  const convertAll = useCallback(async () => {
    const current = itemsRef.current;
    if (current.length === 0) return;
    if (getActiveProcessingJobCount() > 0) {
      setErrorMessage(PROCESSING_BUSY_MESSAGE);
      return;
    }

    const finishJob = beginProcessingJob();
    setIsProcessing(true);
    setErrorMessage(null);

    try {
      for (const item of current) {
        setItems((prev) =>
          prev.map((entry) =>
            entry.id === item.id ? {...entry, status: 'processing', errorMessage: undefined} : entry,
          ),
        );
        try {
          const result = await convertImageFile(item.file, options);
          const outputUrl = URL.createObjectURL(result.blob);
          setItems((prev) =>
            prev.map((entry) => {
              if (entry.id !== item.id) return entry;
              if (entry.outputUrl) URL.revokeObjectURL(entry.outputUrl);
              return {
                ...entry,
                status: 'done',
                outputBlob: result.blob,
                outputUrl,
                outputFilename: result.filename,
                outputWidth: result.width,
                outputHeight: result.height,
              };
            }),
          );
        } catch (error) {
          const message = logFeatureError('image-studio', 'convertAll', error);
          setItems((prev) =>
            prev.map((entry) =>
              entry.id === item.id ? {...entry, status: 'error', errorMessage: message} : entry,
            ),
          );
        }
      }
    } finally {
      setIsProcessing(false);
      finishJob();
    }
  }, [options]);

  const downloadSingle = useCallback((item: ImageQueueItem) => {
    if (!item.outputBlob || !item.outputFilename) return;
    downloadBlob(item.outputBlob, item.outputFilename);
  }, []);

  const downloadZip = useCallback(async () => {
    const completed = itemsRef.current.filter((item) => item.status === 'done' && item.outputBlob && item.outputFilename);
    if (completed.length === 0) return;
    try {
      await exportEntriesAsZip(
        completed.map((item) => ({filename: item.outputFilename!, blob: item.outputBlob!})),
        `offline-studio-images-${options.format}.zip`,
      );
    } catch (error) {
      setErrorMessage(logFeatureError('image-studio', 'downloadZip', error));
    }
  }, [options.format]);

  const summary = useMemo(() => summarizeImageBatch(items), [items]);

  return {
    items,
    options,
    setOptions,
    summary,
    isProcessing,
    isGeneratingSamples,
    errorMessage,
    addFiles,
    loadSamplePack,
    removeItem,
    clearAll,
    convertAll,
    downloadSingle,
    downloadZip,
  };
}
