import { describe, expect, it } from 'vitest';
import { buildLayoutSvg, layoutToJson, parseLayoutJson } from './exporters.js';

const piece = {
  id: 'straight',
  svg: '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205"/></svg>',
};
const switchPiece = {
  id: 'switch',
  isSwitch: true,
  svg: '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205M0 100C68 100 129.904 82 129.904 25"/></svg>',
};
const layout = {
  columns: 2,
  rows: 2,
  tiles: [{ q: 0, r: 0, tileId: 'straight', rotation: 60 }],
};

describe('layout files', () => {
  it('round-trips JSON layout data with mirror and occupancy defaults', () => {
    expect(parseLayoutJson(layoutToJson(layout))).toEqual({
      ...layout,
      tiles: [{ ...layout.tiles[0], flipX: false, flipY: false, trackState: 'free' }],
    });
  });

  it('defaults missing mirror and occupancy fields in legacy JSON', () => {
    const imported = parseLayoutJson(JSON.stringify({
      columns: 2,
      rows: 2,
      tiles: [{ q: 5, r: 4, tileId: 'switch', rotation: 0 }],
    }));
    expect(imported.tiles[0]).toMatchObject({
      flipX: false,
      flipY: false,
      trackState: 'free',
      state: 'closed',
    });
  });

  it('preserves switch state and omits state from non-switch JSON tiles', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [
        { q: 5, r: 4, tileId: 'switch', rotation: 0, state: 'open' },
        { q: 0, r: 0, tileId: 'straight', rotation: 0, state: 'open' },
      ],
    };
    const exported = JSON.parse(layoutToJson(value));
    expect(exported.tiles[0].state).toBe('open');
    expect(exported.tiles[1]).not.toHaveProperty('state');
    expect(parseLayoutJson(layoutToJson(value)).tiles[0].state).toBe('open');
  });

  it('defaults an imported switch without state to closed', () => {
    const imported = parseLayoutJson(JSON.stringify({
      columns: 2,
      rows: 2,
      tiles: [{ q: 5, r: 4, tileId: 'switch', rotation: 0 }],
    }));
    expect(imported.tiles[0].state).toBe('closed');
  });

  it('renders closed and open switch route indicators in exported SVG', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [
        { q: 0, r: 0, tileId: 'switch', rotation: 0, state: 'closed' },
        { q: 1, r: 0, tileId: 'switch', rotation: 60, state: 'open' },
      ],
    };
    const svg = buildLayoutSvg(value, [switchPiece]);
    expect(svg).toContain('data-switch-indicator="closed"');
    expect(svg).toContain('data-switch-indicator="open"');
    expect(svg).toContain('#22c55e');
    expect(svg).toContain('#f59e0b');
  });

  it('applies mirror transforms and occupancy badges in exported SVG', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [
        { q: 0, r: 0, tileId: 'straight', rotation: 0, flipX: true, flipY: false, trackState: 'reserved' },
        { q: 1, r: 0, tileId: 'switch', rotation: 60, flipX: false, flipY: true, state: 'open', trackState: 'occupied' },
      ],
    };
    const svg = buildLayoutSvg(value, [piece, switchPiece]);
    expect(svg).toContain('scale(-1 1)');
    expect(svg).toContain('scale(1 -1)');
    expect(svg).toContain('data-track-state="reserved"');
    expect(svg).toContain('data-track-state="occupied"');
    expect(svg).toContain('#ef4444');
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
