import {useCallback, useEffect, useRef, useState} from 'react';
import {logFeatureError} from '../../../shared/utils/logger';
import {createInspectorSampleFile, inspectLocalMediaFile} from '../processor';
import type {MediaInspectionReport} from '../types';

export function useMediaInspector() {
  const [report, setReport] = useState<MediaInspectionReport | null>(null);
  const [isInspecting, setIsInspecting] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const reportRef = useRef<MediaInspectionReport | null>(null);
  reportRef.current = report;

  useEffect(() => {
    return () => {
      if (reportRef.current?.previewUrl) {
        URL.revokeObjectURL(reportRef.current.previewUrl);
      }
    };
  }, []);

  const inspectFiles = useCallback(async (files: File[]) => {
    const file = files[0];
    if (!file) return;
    setIsInspecting(true);
    setErrorMessage(null);
    setCopiedJson(false);
    try {
      const next = await inspectLocalMediaFile(file);
      if (reportRef.current?.previewUrl) {
        URL.revokeObjectURL(reportRef.current.previewUrl);
      }
      setReport(next);
    } catch (error) {
      setErrorMessage(logFeatureError('media-inspector', 'inspectFiles', error));
    } finally {
      setIsInspecting(false);
    }
  }, []);

  const loadSampleInspection = useCallback(async () => {
    const sample = await createInspectorSampleFile();
    await inspectFiles([sample]);
  }, [inspectFiles]);

  const copyReportJson = useCallback(async () => {
    if (!report) return;
    try {
      const {previewUrl: _previewUrl, ...serializable} = report;
      await navigator.clipboard.writeText(JSON.stringify(serializable, null, 2));
      setCopiedJson(true);
      window.setTimeout(() => setCopiedJson(false), 2000);
    } catch (error) {
      setErrorMessage(logFeatureError('media-inspector', 'copyReportJson', error));
    }
  }, [report]);

  const clearReport = useCallback(() => {
    if (reportRef.current?.previewUrl) {
      URL.revokeObjectURL(reportRef.current.previewUrl);
    }
    setReport(null);
    setErrorMessage(null);
  }, []);

  return {
    report,
    isInspecting,
    copiedJson,
    errorMessage,
    inspectFiles,
    loadSampleInspection,
    copyReportJson,
    clearReport,
  };
}
