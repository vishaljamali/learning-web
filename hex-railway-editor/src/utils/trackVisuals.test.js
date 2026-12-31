import { describe, expect, it } from 'vitest';
import { inlineTrackSvg, trackTransform } from './trackVisuals.js';

const straightSvg = '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205" stroke="#ffffff"/></svg>';
const switchSvg = '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205" stroke="#ffffff"/><path d="M0 100C68 100 129.904 82 129.904 25" stroke="#ffffff"/></svg>';

function paths(svg) {
  return new DOMParser().parseFromString(svg, 'image/svg+xml');
}

describe('track visual helpers', () => {
  it('builds the centered rotate-scale-translate transform in the requested order', () => {
    const transform = trackTransform({ cx: 10, cy: 20, size: 100, rotation: 60, flipX: true, flipY: false });
    const halfWidth = Math.sqrt(3) * 100 / 2;
    expect(transform).toBe(`translate(10 20) rotate(60) scale(-1 1) translate(${-halfWidth} -100)`);
  });

  it('colors inline track paths by occupancy without text badges', () => {
    const free = inlineTrackSvg(straightSvg, { trackState: 'free', darkMode: true });
    const reserved = inlineTrackSvg(straightSvg, { trackState: 'reserved', darkMode: true });
    const occupied = inlineTrackSvg(straightSvg, { trackState: 'occupied', darkMode: true });
    const light = inlineTrackSvg(straightSvg, { trackState: 'free', darkMode: false });
    expect(paths(free).querySelector('path').getAttribute('stroke')).toBe('#e2e8f0');
    expect(paths(reserved).querySelector('path').getAttribute('stroke')).toBe('#facc15');
    expect(paths(occupied).querySelector('path').getAttribute('stroke')).toBe('#ef4444');
    expect(paths(light).querySelector('path').getAttribute('stroke')).toBe('#475569');
    expect(occupied).not.toContain('<text');
  });

  it('highlights the active switch route and dims the inactive route', () => {
    const closed = inlineTrackSvg(switchSvg, { isSwitch: true, switchState: 'closed', trackState: 'occupied', darkMode: true });
    const open = inlineTrackSvg(switchSvg, { isSwitch: true, switchState: 'open', trackState: 'occupied', darkMode: true });
    const closedDoc = paths(closed);
    const openDoc = paths(open);
    expect(closedDoc.querySelector('path[data-route="main"]').getAttribute('stroke')).toBe('#ef4444');
    expect(closedDoc.querySelector('path[data-route="branch"]').getAttribute('stroke')).toBe('#64748b');
    expect(openDoc.querySelector('path[data-route="branch"]').getAttribute('stroke')).toBe('#ef4444');
    expect(openDoc.querySelector('path[data-route="main"]').getAttribute('stroke')).toBe('#64748b');
  });
});
