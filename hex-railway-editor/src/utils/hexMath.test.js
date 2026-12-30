import { describe, expect, it } from 'vitest';
import {
  HEX_WIDTH,
  axialToOffset,
  hexToPixel,
  offsetToAxial,
  pixelToHex,
  pointyVertices,
} from './hexMath.js';

describe('pointy-top hex math', () => {
  it('creates six vertices with vertical left and right edges', () => {
    const points = pointyVertices(100);
    expect(points).toHaveLength(6);
    expect(points[0].x).toBeCloseTo(86.60254037844386);
    expect(points[0].y).toBeCloseTo(50);
    expect(points[1].x).toBeCloseTo(0);
    expect(points[1].y).toBeCloseTo(100);
    expect(points[2].x).toBeCloseTo(-86.60254037844386);
    expect(points[2].y).toBeCloseTo(50);
    expect(points[3].x).toBeCloseTo(-86.60254037844386);
    expect(points[3].y).toBeCloseTo(-50);
    expect(points[4].x).toBeCloseTo(0);
    expect(points[4].y).toBeCloseTo(-100);
    expect(points[5].x).toBeCloseTo(86.60254037844386);
    expect(points[5].y).toBeCloseTo(-50);
    expect(HEX_WIDTH).toBeCloseTo(Math.sqrt(3) * 100);
  });

  it('converts axial coordinates to pixels', () => {
    expect(hexToPixel(0, 0, 100)).toEqual({ x: 0, y: 0 });
    const point = hexToPixel(2, 1, 100);
    expect(point.x).toBeCloseTo(100 * Math.sqrt(3) * 2.5);
    expect(point.y).toBeCloseTo(150);
  });

  it('converts between odd-r offset and axial coordinates', () => {
    expect(offsetToAxial(4, 3)).toEqual({ q: 3, r: 3 });
    expect(axialToOffset(3, 3)).toEqual({ col: 4, row: 3 });
    expect(offsetToAxial(3, 2)).toEqual({ q: 2, r: 2 });
  });

  it('round-trips pixel coordinates to the nearest hex', () => {
    for (const [q, r] of [[0, 0], [2, 1], [-3, 4], [5, -2]]) {
      const pixel = hexToPixel(q, r, 40);
      expect(pixelToHex(pixel.x, pixel.y, 40)).toEqual({ q, r });
    }
  });
});
