import { trackPalette } from '../config/trackPalette.js';

function sameTile(a, b) {
  return a.q === b.q && a.r === b.r;
}

export function isSwitchTile(tile, pieces = trackPalette) {
  return tile.tileId === 'switch' || pieces.some((piece) => piece.id === tile.tileId && piece.isSwitch);
}

export function normalizeTile(tile, pieces = trackPalette) {
  const normalized = {
    q: tile.q,
    r: tile.r,
    tileId: tile.tileId,
    rotation: tile.rotation,
  };
  if (isSwitchTile(tile, pieces)) {
    normalized.state = tile.state === 'open' ? 'open' : 'closed';
  }
  return normalized;
}

export function placeTile(tiles, tile, pieces = trackPalette) {
  const normalized = normalizeTile(tile, pieces);
  return [...tiles.filter((item) => !sameTile(item, tile)), normalized];
}

export function removeTile(tiles, q, r) {
  return tiles.filter((item) => item.q !== q || item.r !== r);
}

export function rotateTile(tiles, q, r, delta = 60, pieces = trackPalette) {
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r) return item;
    const rotated = { ...item, rotation: ((item.rotation + delta) % 360 + 360) % 360 };
    return isSwitchTile(rotated, pieces) ? normalizeTile(rotated, pieces) : rotated;
  });
}

export function toggleSwitchState(tiles, q, r, pieces = trackPalette) {
  return tiles.map((item) => {
    if (item.q !== q || item.r !== r || !isSwitchTile(item, pieces)) return item;
    return { ...item, state: item.state === 'open' ? 'closed' : 'open' };
  });
}
