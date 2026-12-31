import { hexToPixel, offsetToAxial, pointyVertices } from './hexMath.js';
import { normalizeImportedTile, permanentTile, isSwitchTile } from './layout.js';
import { inlineTrackSvg, trackTransform } from './trackVisuals.js';
import { signalSvg } from './signalVisuals.js';

const DEFAULT_SIZE = 100;
const DEFAULT_WIDTH = Math.sqrt(3) * DEFAULT_SIZE;
const DEFAULT_HEIGHT = DEFAULT_SIZE * 2;

export function layoutToJson(layout) {
  return JSON.stringify({
    version: 1,
    columns: layout.columns,
    rows: layout.rows,
    tiles: layout.tiles.map((tile) => permanentTile(tile)),
  }, null, 2);
}

export function parseLayoutJson(text) {
  let value;
  try {
    value = JSON.parse(text);
  } catch {
    throw new Error('This file is not valid JSON.');
  }
  if (!value || !Number.isInteger(value.columns) || value.columns <= 0) {
    throw new Error('Layout columns must be a positive whole number.');
  }
  if (!Number.isInteger(value.rows) || value.rows <= 0) {
    throw new Error('Layout rows must be a positive whole number.');
  }
  if (!Array.isArray(value.tiles)) {
    throw new Error('Layout tiles must be an array.');
  }
  const tiles = value.tiles.map((tile) => {
    if (!tile || !Number.isInteger(tile.q) || !Number.isInteger(tile.r)) {
      throw new Error('Every tile needs whole-number q and r coordinates.');
    }
    if (typeof tile.tileId !== 'string' || !tile.tileId) {
      throw new Error('Every tile needs a track tileId.');
    }
    if (!Number.isFinite(tile.rotation)) {
      throw new Error('Every tile needs a numeric rotation.');
    }
    return normalizeImportedTile(tile);
  });
  return { columns: value.columns, rows: value.rows, tiles };
}

export function getLayoutBounds(layout, size = DEFAULT_SIZE, margin = 20) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  const vertices = pointyVertices(size);
  for (let row = 0; row < layout.rows; row += 1) {
    for (let col = 0; col < layout.columns; col += 1) {
      const axial = offsetToAxial(col, row);
      const center = hexToPixel(axial.q, axial.r, size);
      for (const vertex of vertices) {
        minX = Math.min(minX, center.x + vertex.x);
        minY = Math.min(minY, center.y + vertex.y);
        maxX = Math.max(maxX, center.x + vertex.x);
        maxY = Math.max(maxY, center.y + vertex.y);
      }
    }
  }
  return {
    x: minX - margin,
    y: minY - margin,
    width: maxX - minX + margin * 2,
    height: maxY - minY + margin * 2,
  };
}

export function buildLayoutSvg(layout, pieces, options = {}) {
  const size = options.size || DEFAULT_SIZE;
  const bounds = getLayoutBounds(layout, size);
  const background = options.background || '#0f172a';
  const gridColor = options.gridColor || '#334155';
  const includeGrid = options.includeGrid !== false;
  const darkMode = options.darkMode !== false;
  const grid = [];
  if (includeGrid) {
    const vertices = pointyVertices(size);
    for (let row = 0; row < layout.rows; row += 1) {
      for (let col = 0; col < layout.columns; col += 1) {
        const axial = offsetToAxial(col, row);
        const center = hexToPixel(axial.q, axial.r, size);
        const points = vertices.map((vertex) => `${center.x + vertex.x},${center.y + vertex.y}`).join(' ');
        grid.push(`<polygon points="${points}" fill="none" stroke="${gridColor}" stroke-width="1"/>`);
      }
    }
  }
  const tiles = layout.tiles.map((tile) => {
    const piece = pieces.find((item) => item.id === tile.tileId);
    if (!piece || !piece.svg) return '';
    const center = hexToPixel(tile.q, tile.r, size);
    const width = DEFAULT_WIDTH * size / DEFAULT_SIZE;
    const height = DEFAULT_HEIGHT * size / DEFAULT_SIZE;
    const transform = trackTransform({ cx: center.x, cy: center.y, size, rotation: tile.rotation, flipX: tile.flipX, flipY: tile.flipY });
    const switchState = tile.state || 'closed';
    const switchTile = isSwitchTile(tile, pieces);
    const trackState = tile.trackState || 'free';
    const artwork = inlineTrackSvg(piece.svg, {
      trackState,
      switchState,
      isSwitch: switchTile,
      darkMode,
      width,
      height,
    });
    const stateAttributes = `data-track-state="${trackState}"${switchTile ? ` data-switch-state="${switchState}"` : ''}`;
    const signals = (tile.signals || []).map((signal) => signalSvg(signal, center.x, center.y)).join('');
    return `<g data-tile="${tile.q},${tile.r}" ${stateAttributes} transform="${transform}">${artwork}</g>${signals}`;
  }).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${bounds.width}" height="${bounds.height}" viewBox="${bounds.x} ${bounds.y} ${bounds.width} ${bounds.height}"><title>Hex railway layout</title><rect x="${bounds.x}" y="${bounds.y}" width="${bounds.width}" height="${bounds.height}" fill="${background}"/>${grid.join('')}${tiles}</svg>`;
}

export function svgToPngBlob(svgString, scale = 2) {
  return new Promise((resolve, reject) => {
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const image = new Image();
    image.onload = () => {
      const widthMatch = svgString.match(/width="([\d.]+)"/);
      const heightMatch = svgString.match(/height="([\d.]+)"/);
      const width = Number(widthMatch?.[1]) || image.width || 1200;
      const height = Number(heightMatch?.[1]) || image.height || 800;
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const context = canvas.getContext('2d');
      if (!context) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas is not available.'));
        return;
      }
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob((png) => png ? resolve(png) : reject(new Error('Could not create PNG.')), 'image/png');
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not render the SVG image.'));
    };
    image.src = url;
  });
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
