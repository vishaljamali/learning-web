import { describe, expect, it } from 'vitest';
import { placeTile, removeTile, rotateTile, toggleSwitchState, flipTile, cycleTrackState, addSignal, removeSignal } from './layout.js';

describe('track tile operations', () => {
  const straight = { q: 1, r: 2, tileId: 'straight', rotation: 0 };

  it('places one tile and replaces an occupied tile without mutating input', () => {
    const original = [straight];
    const replacement = { q: 1, r: 2, tileId: 'switch', rotation: 60 };
    const result = placeTile(original, replacement);
    expect(result).toEqual([{ ...replacement, state: 'closed', flipX: false, flipY: false, trackState: 'free' }]);
    expect(original).toEqual([straight]);
    expect(placeTile(result, { q: 3, r: 4, tileId: 'curve-gentle', rotation: 0 })).toHaveLength(2);
  });

  it('defaults switches to closed and omits state on non-switch tiles', () => {
    const switchTile = placeTile([], { q: 5, r: 4, tileId: 'switch', rotation: 0 })[0];
    expect(switchTile.state).toBe('closed');
    expect(placeTile([], straight)[0]).toMatchObject({ flipX: false, flipY: false, trackState: 'free' });
    expect(placeTile([], straight)[0]).not.toHaveProperty('state');
  });

  it('flips only the requested switch between closed and open', () => {
    const tiles = [{ q: 5, r: 4, tileId: 'switch', rotation: 0, state: 'closed' }, straight];
    const open = toggleSwitchState(tiles, 5, 4);
    expect(open[0].state).toBe('open');
    expect(open[1]).toBe(straight);
    expect(toggleSwitchState(open, 5, 4)[0].state).toBe('closed');
  });

  it('flips only the requested tile on the chosen axis', () => {
    const other = { q: 2, r: 2, tileId: 'straight', rotation: 0 };
    const tiles = [{ ...straight, trackState: 'reserved' }, other];
    const horizontal = flipTile(tiles, 1, 2, 'x');
    expect(horizontal[0].flipX).toBe(true);
    expect(horizontal[0].flipY).toBe(false);
    expect(horizontal[0].trackState).toBe('reserved');
    expect(horizontal[1]).toBe(other);
    expect(flipTile(horizontal, 1, 2, 'y')[0].flipY).toBe(true);
  });

  it('cycles occupancy through free, reserved, and occupied', () => {
    const other = { q: 2, r: 2, tileId: 'straight', rotation: 0 };
    let tiles = [{ ...straight, trackState: 'free' }, other];
    tiles = cycleTrackState(tiles, 1, 2);
    expect(tiles[0].trackState).toBe('reserved');
    tiles = cycleTrackState(tiles, 1, 2);
    expect(tiles[0].trackState).toBe('occupied');
    tiles = cycleTrackState(tiles, 1, 2);
    expect(tiles[0].trackState).toBe('free');
    expect(tiles[1]).toBe(other);
  });

  it('adds up to two unique signals and removes them by direction', () => {
    let tiles = [{ q: 1, r: 2, tileId: 'straight', rotation: 0 }];
    tiles = addSignal(tiles, 1, 2, 0);
    tiles = addSignal(tiles, 1, 2, 180);
    expect(tiles[0].signals).toEqual([{ direction: 0, aspect: 'red' }, { direction: 180, aspect: 'red' }]);
    tiles = addSignal(tiles, 1, 2, 0);
    expect(tiles[0].signals).toHaveLength(2);
    tiles = addSignal(tiles, 1, 2, 60);
    expect(tiles[0].signals).toHaveLength(2);
    tiles = removeSignal(tiles, 1, 2, 0);
    expect(tiles[0].signals).toEqual([{ direction: 180, aspect: 'red' }]);
    tiles = removeSignal(tiles, 1, 2);
    expect(tiles[0]).not.toHaveProperty('signals');
  });

  it('rotates a tile in place and wraps to six directions', () => {
    const result = rotateTile([{ ...straight, rotation: 300 }], 1, 2, 60);
    expect(result[0].rotation).toBe(0);
    expect(rotateTile(result, 1, 2, -60)[0].rotation).toBe(300);
  });

  it('erases only the requested tile', () => {
    const other = { q: 2, r: 2, tileId: 'straight', rotation: 0 };
    expect(removeTile([straight, other], 1, 2)).toEqual([other]);
  });
});
