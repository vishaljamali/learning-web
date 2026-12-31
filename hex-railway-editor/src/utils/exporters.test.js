import { describe, expect, it } from 'vitest';
import { buildLayoutSvg, layoutToJson, parseLayoutJson } from './exporters.js';

const piece = {
  id: 'straight',
  svg: '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205" stroke="#ffffff"/></svg>',
};
const switchPiece = {
  id: 'switch',
  isSwitch: true,
  svg: '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205" stroke="#ffffff"/><path d="M0 100C68 100 129.904 82 129.904 25" stroke="#ffffff"/></svg>',
};
const layout = {
  columns: 2,
  rows: 2,
  tiles: [{ q: 0, r: 0, tileId: 'straight', rotation: 60 }],
};

function svgDocument(svg) {
  return new DOMParser().parseFromString(svg, 'image/svg+xml');
}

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

  it('exports only permanent layout properties', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [{ q: 5, r: 4, tileId: 'switch', rotation: 0, flipX: true, flipY: false, state: 'open', trackState: 'occupied' }],
    };
    const exported = JSON.parse(layoutToJson(value));
    expect(exported.tiles[0]).toEqual({ q: 5, r: 4, tileId: 'switch', rotation: 0, flipX: true, flipY: false });
  });

  it('resets runtime states when importing JSON', () => {
    const imported = parseLayoutJson(JSON.stringify({
      columns: 2,
      rows: 2,
      tiles: [{ q: 5, r: 4, tileId: 'switch', rotation: 0, flipX: true, state: 'open', trackState: 'occupied' }],
    }));
    expect(imported.tiles[0]).toMatchObject({ flipX: true, flipY: false, state: 'closed', trackState: 'free' });
  });

  it('omits runtime states from JSON and resets them on import', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [
        { q: 5, r: 4, tileId: 'switch', rotation: 0, state: 'open' },
        { q: 0, r: 0, tileId: 'straight', rotation: 0, state: 'open' },
      ],
    };
    const exported = JSON.parse(layoutToJson(value));
    expect(exported.tiles[0]).not.toHaveProperty('state');
    expect(exported.tiles[0]).not.toHaveProperty('trackState');
    expect(exported.tiles[1]).not.toHaveProperty('state');
    expect(exported.tiles[1]).not.toHaveProperty('trackState');
    expect(parseLayoutJson(layoutToJson(value)).tiles[0].state).toBe('closed');
    expect(parseLayoutJson(layoutToJson(value)).tiles[0].trackState).toBe('free');
  });

  it('defaults an imported switch without state to closed', () => {
    const imported = parseLayoutJson(JSON.stringify({
      columns: 2,
      rows: 2,
      tiles: [{ q: 5, r: 4, tileId: 'switch', rotation: 0 }],
    }));
    expect(imported.tiles[0].state).toBe('closed');
  });

  it('exports signal directions without aspects and resets aspects on import', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [{
        q: 4,
        r: 2,
        tileId: 'switch',
        rotation: 0,
        flipX: false,
        flipY: false,
        state: 'open',
        trackState: 'occupied',
        signals: [{ direction: 0, aspect: 'green' }, { direction: 180, aspect: 'red' }],
      }],
    };
    const exported = JSON.parse(layoutToJson(value));
    expect(exported.tiles[0]).not.toHaveProperty('state');
    expect(exported.tiles[0]).not.toHaveProperty('trackState');
    const imported = parseLayoutJson(JSON.stringify(value));
    expect(imported.tiles[0].signals).toEqual([{ direction: 0, aspect: 'red' }, { direction: 180, aspect: 'red' }]);
    expect(imported.tiles[0].state).toBe('closed');
    expect(imported.tiles[0].trackState).toBe('free');
  });

  it('colors active switch routes in exported inline SVG without text badges', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [
        { q: 0, r: 0, tileId: 'switch', rotation: 0, state: 'closed', trackState: 'occupied' },
        { q: 1, r: 0, tileId: 'switch', rotation: 60, state: 'open', trackState: 'occupied' },
      ],
    };
    const svg = buildLayoutSvg(value, [switchPiece]);
    const document = svgDocument(svg);
    const closed = document.querySelector('g[data-tile="0,0"]');
    const open = document.querySelector('g[data-tile="1,0"]');
    expect(closed.querySelector('path[data-route="main"]').getAttribute('stroke')).toBe('#ef4444');
    expect(closed.querySelector('path[data-route="branch"]').getAttribute('stroke')).toBe('#64748b');
    expect(open.querySelector('path[data-route="branch"]').getAttribute('stroke')).toBe('#ef4444');
    expect(open.querySelector('path[data-route="main"]').getAttribute('stroke')).toBe('#64748b');
    expect(document.querySelector('text')).toBeNull();
    expect(svg).not.toContain('data-switch-indicator');
  });

  it('applies mirror transforms and occupancy path colors in exported SVG', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [
        { q: 0, r: 0, tileId: 'straight', rotation: 0, flipX: true, flipY: false, trackState: 'reserved' },
        { q: 1, r: 0, tileId: 'switch', rotation: 60, flipX: false, flipY: true, state: 'open', trackState: 'occupied' },
      ],
    };
    const svg = buildLayoutSvg(value, [piece, switchPiece]);
    const document = svgDocument(svg);
    const reserved = document.querySelector('g[data-tile="0,0"]');
    const occupied = document.querySelector('g[data-tile="1,0"]');
    expect(svg).toContain('scale(-1 1)');
    expect(svg).toContain('scale(1 -1)');
    expect(reserved.getAttribute('data-track-state')).toBe('reserved');
    expect(reserved.querySelector('path').getAttribute('stroke')).toBe('#facc15');
    expect(occupied.getAttribute('data-track-state')).toBe('occupied');
    expect(occupied.querySelector('path[data-route="branch"]').getAttribute('stroke')).toBe('#ef4444');
    expect(document.querySelector('text')).toBeNull();
  });

  it('includes signal graphics and aspects in exported SVG', () => {
    const value = {
      columns: 2,
      rows: 2,
      tiles: [{
        q: 0,
        r: 0,
        tileId: 'straight',
        rotation: 0,
        signals: [{ direction: 0, aspect: 'red' }, { direction: 180, aspect: 'green' }],
      }],
    };
    const svg = buildLayoutSvg(value, [piece]);
    const document = svgDocument(svg);
    expect(document.querySelectorAll('[data-signal]').length).toBe(2);
    expect(document.querySelector('[data-signal][data-direction="0"] [data-lens="red"]').getAttribute('fill')).toBe('#ef4444');
    expect(document.querySelector('[data-signal][data-direction="180"] [data-lens="green"]').getAttribute('fill')).toBe('#22c55e');
    expect(document.querySelector('[data-signal-pushbutton]').getAttribute('cx')).toBe('-26');
    expect(document.querySelector('[data-signal-mast]').getAttribute('d')).toBe('M -24 26 H 18');
    expect(document.querySelector('[data-signal-head]').getAttribute('x')).toBe('-12');
    expect(document.querySelector('[data-lens="red"]').getAttribute('cx')).toBe('-4');
    expect(document.querySelector('[data-lens="green"]').getAttribute('cx')).toBe('10');
    expect(document.querySelector('text')).toBeNull();
  });

  it('rejects invalid imported layouts', () => {
    expect(() => parseLayoutJson('{"columns":2,"rows":2,"tiles":"bad"}')).toThrow(/tiles/i);
    expect(() => parseLayoutJson('{"columns":0,"rows":2,"tiles":[]}')).toThrow(/columns/i);
  });

  it('embeds inline track artwork without external references', () => {
    const svg = buildLayoutSvg(layout, [piece]);
    expect(svg).toContain('data-route="main"');
    expect(svg).not.toContain('<use');
    expect(svg).not.toContain('tracks/straight.svg');
    expect(svg).not.toContain('hover');
  });
});
