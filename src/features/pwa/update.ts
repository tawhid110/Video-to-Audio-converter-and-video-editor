type ApplyUpdate = (reloadPage?: boolean) => Promise<void>;

const listeners = new Set<() => void>();
let applyUpdate: ApplyUpdate | null = null;
let updateReady = false;

export function setServiceWorkerUpdateAction(action: ApplyUpdate): void {
  applyUpdate = action;
}

export function markServiceWorkerUpdateReady(): void {
  updateReady = true;
  listeners.forEach((listener) => listener());
}

export function isServiceWorkerUpdateReady(): boolean {
  return updateReady;
}

export function subscribeToServiceWorkerUpdate(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function applyServiceWorkerUpdate(): Promise<void> {
  if (!updateReady || !applyUpdate) {
    throw new Error('The app update is not ready yet.');
  }
  await applyUpdate(true);
}
