import { describe, expect, it } from 'vitest';
import { buildLayoutSvg, layoutToJson, parseLayoutJson } from './exporters.js';

const piece = {
  id: 'straight',
  svg: '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205"/></svg>',
};
const layout = {
  columns: 2,
  rows: 2,
  tiles: [{ q: 0, r: 0, tileId: 'straight', rotation: 60 }],
};

describe('layout files', () => {
  it('round-trips JSON layout data', () => {
    expect(parseLayoutJson(layoutToJson(layout))).toEqual(layout);
  });

  it('rejects invalid imported layouts', () => {
    expect(() => parseLayoutJson('{"columns":2,"rows":2,"tiles":"bad"}')).toThrow(/tiles/i);
    expect(() => parseLayoutJson('{"columns":0,"rows":2,"tiles":[]}')).toThrow(/columns/i);
  });

  it('embeds track symbols and uses local references in a clean SVG', () => {
    const svg = buildLayoutSvg(layout, [piece]);
    expect(svg).toContain('<symbol id="track-straight"');
    expect(svg).toContain('href="#track-straight"');
    expect(svg).toContain('rotate(60)');
    expect(svg).not.toContain('tracks/straight.svg');
    expect(svg).not.toContain('hover');
  });
});
