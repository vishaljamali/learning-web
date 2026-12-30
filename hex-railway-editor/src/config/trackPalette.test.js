import { describe, expect, it } from 'vitest';
import { trackPalette } from './trackPalette.js';

describe('track palette configuration', () => {
  it('registers all four pointy-top starter tracks', () => {
    expect(trackPalette.map((piece) => piece.id)).toEqual([
      'straight',
      'curve-gentle',
      'curve-sharp',
      'switch',
    ]);
    for (const piece of trackPalette) {
      expect(piece.name).toBeTruthy();
      expect(piece.svgPath).toMatch(/^tracks\/.+\.svg$/);
      expect(piece.category).toBeTruthy();
    }
  });
});
