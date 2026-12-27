import React, {useSyncExternalStore} from 'react';
import {RotateCcw, X} from 'lucide-react';
import {ffmpegService} from '../ffmpeg/ffmpegService';

interface ProcessingActionsProps {
  isProcessing: boolean;
  onRetry?: () => void;
}

export const ProcessingActions: React.FC<ProcessingActionsProps> = ({isProcessing, onRetry}) => {
  const ffmpegActive = useSyncExternalStore(
    (listener) => ffmpegService.subscribeActive(() => listener()),
    () => ffmpegService.isActive(),
    () => false,
  );

  return (
    <div className="flex flex-wrap items-center gap-2">
      {isProcessing && ffmpegActive && (
        <button
          type="button"
          onClick={() => ffmpegService.cancelCurrentJob()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900/60 dark:text-red-300 dark:hover:bg-red-950/40"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
          Cancel
        </button>
      )}
      {!isProcessing && onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 dark:border-blue-400/20 dark:text-sky-300 dark:hover:bg-blue-950/30"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Retry
        </button>
      )}
    </div>
  );
};
