import React from 'react';

interface ProgressBarProps {
  value: number;
  label?: string;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({value, label}) => {
  const percent = Math.max(0, Math.min(100, Math.round(value * 100)));
  return (
    <div className="w-full">
      {label && (
        <div className="mb-1.5 flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
          <span className="truncate">{label}</span>
          <span className="tabular-metric font-medium text-slate-900 dark:text-slate-100">{percent}%</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800"
      >
        <div
          className="h-full rounded-full bg-blue-600 transition-transform duration-150 ease-out origin-left"
          style={{transform: `scaleX(${percent / 100})`}}
        />
      </div>
    </div>
  );
};
