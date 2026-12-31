import { trackPalette } from '../config/trackPalette.js';
import { normalizeSignals, SIGNAL_DIRECTIONS } from './signals.js';

const defaultPieces = trackPalette;

function sameTile(a, b) {
  return a.q === b.q && a.r === b.r;
}

export function isSwitchTile(tile, pieces) {
  const available = pieces || defaultPieces;
  return tile.tileId === 'switch' || available.some((piece) => piece.id === tile.tileId && piece.isSwitch);
}

export function permanentTile(tile) {
  const permanent = {
    q: tile.q,
    r: tile.r,
    tileId: tile.tileId,
    rotation: tile.rotation,
    flipX: tile.flipX === true,
    flipY: tile.flipY === true,
  };
  const signals = normalizeSignals(tile.signals, true).map((signal) => ({ direction: signal.direction }));
  if (signals.length) permanent.signals = signals;
  return permanent;
}

export function normalizeTile(tile, pieces) {
  const available = pieces || defaultPieces;
  const normalized = permanentTile(tile);
  const signals = normalizeSignals(tile.signals);
  if (signals.length) normalized.signals = signals;
  else delete normalized.signals;
  if (isSwitchTile(tile, available)) {
    normalized.state = tile.state === 'open' ? 'open' : 'closed';
  }
  normalized.trackState = ['free', 'reserved', 'occupied'].includes(tile.trackState) ? tile.trackState : 'free';
  return normalized;
}

export function normalizeImportedTile(tile, pieces) {
  return normalizeTile(permanentTile(tile), pieces);
}

export function placeTile(tiles, tile, pieces) {
  const normalized = normalizeTile(tile, pieces);
  const remaining = tiles.reduce((result, item) => {
    if (sameTile(item, tile)) return result;
    result.push(item);
    return result;
  }, []);
  return remaining.concat(normalized);
}

export function removeTile(tiles, q, r) {
  return tiles.filter((item) => item.q !== q || item.r !== r);
}

export function rotateTile(tiles, q, r, delta = 60, pieces) {
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r) return item;
    const rotated = { ...item, rotation: ((item.rotation + delta) % 360 + 360) % 360 };
    return normalizeTile(rotated, pieces);
  });
}

export function toggleSwitchState(tiles, q, r, pieces) {
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r || !isSwitchTile(item, pieces)) return item;
    return normalizeTile({ ...item, state: item.state === 'open' ? 'closed' : 'open' }, pieces);
  });
}

export function flipTile(tiles, q, r, axis, pieces) {
  if (!['x', 'y'].includes(axis)) return tiles;
  const key = axis === 'x' ? 'flipX' : 'flipY';
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r) return item;
    return normalizeTile({ ...item, [key]: !item[key] }, pieces);
  });
}

export function cycleTrackState(tiles, q, r, pieces) {
  const states = ['free', 'reserved', 'occupied'];
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r) return item;
    const current = states.includes(item.trackState) ? item.trackState : 'free';
    const next = states[(states.indexOf(current) + 1) % states.length];
    return normalizeTile({ ...item, trackState: next }, pieces);
  });
}

export function addSignal(tiles, q, r, direction, pieces) {
  if (!SIGNAL_DIRECTIONS.includes(direction)) return tiles;
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r) return item;
    const signals = normalizeSignals(item.signals);
    if (signals.some((signal) => signal.direction === direction) || signals.length >= 2) return item;
    return normalizeTile({ ...item, signals: [...signals, { direction, aspect: 'red' }] }, pieces);
  });
}

export function removeSignal(tiles, q, r, direction, pieces) {
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r) return item;
    const signals = normalizeSignals(item.signals);
    let next;
    if (direction === undefined || direction === null) {
      next = signals.length === 1 ? [] : signals;
    } else {
      next = signals.filter((signal) => signal.direction !== direction);
      if (next.length === signals.length && signals.length === 1) next = [];
    }
    if (next.length === signals.length) return item;
    const updated = { ...item };
    if (next.length) updated.signals = next;
    else delete updated.signals;
    return normalizeTile(updated, pieces);
  });
}
