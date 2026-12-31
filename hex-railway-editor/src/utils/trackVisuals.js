export function trackTransform({ cx, cy, size = 100, rotation = 0, flipX = false, flipY = false }) {
  const width = Math.sqrt(3) * size;
  const height = size * 2;
  return `translate(${cx} ${cy}) rotate(${rotation}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1}) translate(${-width / 2} ${-height / 2})`;
}

export function getOccupancyVisual(trackState = 'free', size = 100) {
  if (!['reserved', 'occupied'].includes(trackState)) return null;
  const occupied = trackState === 'occupied';
  return {
    state: occupied ? 'occupied' : 'reserved',
    color: occupied ? '#ef4444' : '#f59e0b',
    label: occupied ? 'O' : 'R',
    width: size * 0.56,
    height: size * 0.26,
    radius: size * 0.08,
    fontSize: size * 0.16,
  };
}

export function occupancyIndicatorSvg(trackState = 'free', size = 100) {
  const visual = getOccupancyVisual(trackState, size);
  if (!visual) return '';
  return `<g data-track-state="${visual.state}" pointer-events="none"><rect x="${-visual.width / 2}" y="${-visual.height / 2}" width="${visual.width}" height="${visual.height}" rx="${visual.radius}" fill="${visual.color}" stroke="#ffffff" stroke-width="${size * 0.025}"/><text x="0" y="${size * 0.055}" text-anchor="middle" font-family="sans-serif" font-size="${visual.fontSize}" font-weight="700" fill="#ffffff">${visual.label}</text></g>`;
}
