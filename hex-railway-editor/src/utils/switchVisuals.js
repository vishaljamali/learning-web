export function getSwitchVisual(state = 'closed', size = 100) {
  const width = Math.sqrt(3) * size;
  const open = state === 'open';
  return {
    state: open ? 'open' : 'closed',
    color: open ? '#f59e0b' : '#22c55e',
    path: open
      ? `M ${-width / 2} 0 C ${-width * 0.11} 0 ${width / 4} ${-size * 0.18} ${width / 4} ${-size * 0.75}`
      : `M ${-width * 0.42} 0 H ${width * 0.42}`,
    dot: open ? { cx: width / 4, cy: -size * 0.75 } : { cx: width * 0.28, cy: 0 },
    radius: size * 0.11,
    strokeWidth: size * 0.10,
  };
}

export function switchIndicatorSvg(state = 'closed', size = 100) {
  const visual = getSwitchVisual(state, size);
  return `<g data-switch-indicator="${visual.state}" data-switch-state="${visual.state}" pointer-events="none"><path d="${visual.path}" fill="none" stroke="${visual.color}" stroke-width="${visual.strokeWidth}" stroke-linecap="round" opacity=".92"/><circle cx="${visual.dot.cx}" cy="${visual.dot.cy}" r="${visual.radius}" fill="${visual.color}" stroke="#ffffff" stroke-width="${size * 0.035}"/></g>`;
}
