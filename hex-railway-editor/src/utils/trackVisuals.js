export function trackTransform({ cx, cy, size = 100, rotation = 0, flipX = false, flipY = false }) {
  const width = Math.sqrt(3) * size;
  const height = size * 2;
  return `translate(${cx} ${cy}) rotate(${rotation}) scale(${flipX ? -1 : 1} ${flipY ? -1 : 1}) translate(${-width / 2} ${-height / 2})`;
}

export function trackColor(trackState = 'free', darkMode = true) {
  if (trackState === 'reserved') return '#facc15';
  if (trackState === 'occupied') return '#ef4444';
  return darkMode ? '#e2e8f0' : '#475569';
}

export function inlineTrackSvg(svgString, options = {}) {
  const document = new DOMParser().parseFromString(svgString, 'image/svg+xml');
  const root = document.documentElement;
  const trackState = options.trackState || 'free';
  const switchState = options.switchState || 'closed';
  const darkMode = options.darkMode !== false;
  const width = options.width || 173.205;
  const height = options.height || 200;
  root.setAttribute('width', width);
  root.setAttribute('height', height);
  root.setAttribute('data-track-state', trackState);
  if (options.isSwitch) root.setAttribute('data-switch-state', switchState);
  if (!root.getAttribute('viewBox')) root.setAttribute('viewBox', '0 0 173.205 200');
  root.querySelectorAll('path, line').forEach((element) => {
    const data = element.getAttribute('d') || '';
    const branch = Boolean(options.isSwitch && /[Cc]/.test(data));
    const route = options.isSwitch ? (branch ? 'branch' : 'main') : 'main';
    const active = !options.isSwitch || (options.switchState === 'open' ? branch : branch === false);
    const color = active ? trackColor(trackState, darkMode) : (darkMode ? '#64748b' : '#94a3b8');
    const strokeWidth = Number(element.getAttribute('stroke-width') || 4);
    element.setAttribute('data-route', route);
    element.setAttribute('stroke', color);
    element.setAttribute('stroke-opacity', active ? (strokeWidth >= 20 ? 0.45 : 0.95) : 0.25);
  });
  return new XMLSerializer().serializeToString(document);
}
