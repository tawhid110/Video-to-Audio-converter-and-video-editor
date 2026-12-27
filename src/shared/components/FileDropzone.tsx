import React, {useId, useRef, useState} from 'react';
import {Upload} from 'lucide-react';

interface FileDropzoneProps {
  accept: string;
  multiple?: boolean;
  title: string;
  description: string;
  onFilesSelected: (files: File[]) => void;
  sampleActionLabel?: string;
  onLoadSample?: () => void;
  sampleBusy?: boolean;
}

export const FileDropzone: React.FC<FileDropzoneProps> = ({
  accept,
  multiple = true,
  title,
  description,
  onFilesSelected,
  sampleActionLabel,
  onLoadSample,
  sampleBusy = false,
}) => {
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    onFilesSelected(Array.from(fileList));
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        handleFiles(event.dataTransfer.files);
      }}
      className={`rounded-2xl border border-dashed p-6 transition-colors ${
        dragging
          ? 'border-blue-500 bg-blue-50/80 dark:border-sky-400 dark:bg-blue-950/40'
          : 'border-blue-200 bg-white hover:border-blue-400 dark:border-blue-400/20 dark:bg-[#15223b] dark:hover:border-blue-400/40'
      }`}
    >
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => handleFiles(event.target.files)}
      />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200">
            <Upload className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{title}</p>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{description}</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {sampleActionLabel && onLoadSample && (
            <button
              type="button"
              disabled={sampleBusy}
              onClick={onLoadSample}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-50 whitespace-nowrap shrink-0 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {sampleBusy ? 'Generating...' : sampleActionLabel}
            </button>
          )}
          <label
            htmlFor={inputId}
            className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-slate-800 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-blue-600 whitespace-nowrap shrink-0 dark:bg-blue-600 dark:hover:bg-blue-500"
          >
            Choose {multiple ? 'Files' : 'File'}
          </label>
        </div>
      </div>
    </div>
  );
};
