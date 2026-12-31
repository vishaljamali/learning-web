import { describe, expect, it } from 'vitest';
import { occupancyIndicatorSvg, trackTransform } from './trackVisuals.js';

describe('track visual helpers', () => {
  it('builds the centered rotate-scale-translate transform in the requested order', () => {
    const transform = trackTransform({ cx: 10, cy: 20, size: 100, rotation: 60, flipX: true, flipY: false });
    const halfWidth = Math.sqrt(3) * 100 / 2;
    expect(transform).toBe(`translate(10 20) rotate(60) scale(-1 1) translate(${-halfWidth} -100)`);
  });

  it('renders no badge for free track and colored badges for reserved and occupied', () => {
    expect(occupancyIndicatorSvg('free', 100)).toBe('');
    expect(occupancyIndicatorSvg('reserved', 100)).toContain('data-track-state="reserved"');
    expect(occupancyIndicatorSvg('reserved', 100)).toContain('#f59e0b');
    expect(occupancyIndicatorSvg('occupied', 100)).toContain('data-track-state="occupied"');
    expect(occupancyIndicatorSvg('occupied', 100)).toContain('#ef4444');
  });
});
