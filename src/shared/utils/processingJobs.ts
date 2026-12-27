const listeners = new Set<() => void>();
let activeJobs = 0;
export const PROCESSING_BUSY_MESSAGE =
  'Another local task is already running. Wait for it to finish before starting a new one.';

export function getActiveProcessingJobCount(): number {
  return activeJobs;
}

export function subscribeToProcessingJobs(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function beginProcessingJob(): () => void {
  activeJobs += 1;
  listeners.forEach((listener) => listener());
  let finished = false;

  return () => {
    if (finished) return;
    finished = true;
    activeJobs = Math.max(0, activeJobs - 1);
    listeners.forEach((listener) => listener());
  };
}
