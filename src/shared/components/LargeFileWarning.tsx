import React from 'react';
import {formatBytes} from '../utils/formatters';

type MediaKind = 'audio' | 'video' | 'image';

const WARNING_LIMITS: Record<MediaKind, number> = {
  audio: 100 * 1024 * 1024,
  video: 250 * 1024 * 1024,
  image: 100 * 1024 * 1024,
};

interface LargeFileWarningProps {
  files: readonly Pick<File, 'size'>[];
  kind: MediaKind;
}

export const LargeFileWarning: React.FC<LargeFileWarningProps> = ({files, kind}) => {
  const totalSize = files.reduce((total, file) => total + file.size, 0);
  if (totalSize <= WARNING_LIMITS[kind]) return null;

  return (
    <p
      role="status"
      className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/30 dark:text-amber-200"
    >
      Large {kind} selection ({formatBytes(totalSize)}) may use substantial device memory and take longer.
      Try fewer files, a shorter trim, or a smaller output size.
    </p>
  );
};
