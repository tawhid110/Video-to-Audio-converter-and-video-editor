export function logFeatureError(feature: string, fnName: string, error: unknown): string {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`[${feature}:${fnName}]`, error);
  return message;
}

export function logFeatureInfo(feature: string, fnName: string, detail: string): void {
  console.info(`[${feature}:${fnName}] ${detail}`);
}
