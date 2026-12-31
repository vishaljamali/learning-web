export const SIGNAL_DIRECTIONS = [0, 60, 120, 180, 240, 300];

export function normalizeSignals(signals, resetAspect = false) {
  if (!Array.isArray(signals)) return [];
  const seen = new Set();
  const normalized = [];
  for (const signal of signals) {
    if (!signal || !SIGNAL_DIRECTIONS.includes(signal.direction) || seen.has(signal.direction)) continue;
    seen.add(signal.direction);
    normalized.push({
      direction: signal.direction,
      aspect: !resetAspect && signal.aspect === 'green' ? 'green' : 'red',
    });
    if (normalized.length === 2) break;
  }
  return normalized;
}
