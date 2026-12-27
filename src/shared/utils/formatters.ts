export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const exp = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / Math.pow(1024, exp);
  return exp === 0 ? `${Math.round(value)} B` : `${value.toFixed(value >= 100 ? 0 : 1)} ${units[exp]}`;
}

export function formatDuration(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '00:00.0';
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${secs.toFixed(1).padStart(4, '0')}`;
}

export function formatSavingsDelta(originalBytes: number, outputBytes: number): {
  label: string;
  percent: number;
  reduced: boolean;
} {
  if (originalBytes <= 0 || outputBytes < 0) {
    return {label: '0%', percent: 0, reduced: false};
  }
  const diff = originalBytes - outputBytes;
  const pct = Math.round((Math.abs(diff) / originalBytes) * 100);
  if (diff >= 0) {
    return {label: `-${pct}%`, percent: pct, reduced: true};
  }
  return {label: `+${pct}%`, percent: pct, reduced: false};
}

export function stripExtension(filename: string): string {
  const trimmed = filename.trim();
  const lastDot = trimmed.lastIndexOf('.');
  if (lastDot <= 0) return trimmed || 'output';
  return trimmed.slice(0, lastDot);
}

export function buildOutputFilename(originalName: string, nextExt: string, suffix = ''): string {
  const base = stripExtension(originalName).replace(/[^\w\-(). ]+/g, '_').trim() || 'media';
  const cleanExt = nextExt.replace(/^\./, '').toLowerCase();
  const cleanSuffix = suffix ? `-${suffix}` : '';
  return `${base}${cleanSuffix}.${cleanExt}`;
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
