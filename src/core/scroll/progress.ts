export function progressOf(scrollTop: number, maxScroll: number): number {
  if (maxScroll <= 0) return 0;
  return Math.min(1, Math.max(0, scrollTop / maxScroll));
}

export function quantizeProgress(progress: number, step = 0.005): number {
  if (step <= 0) return progress;
  return Math.round(progress / step) * step;
}
