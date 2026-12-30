(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./grid-model.js'));
  else root.GridRenderer = factory(root.GridModel);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (GridModel) {
  'use strict';

  const COLORS = {
    background: '#1e1e1e',
    grid: 'rgba(255, 255, 255, 0.055)',
    gridMajor: 'rgba(255, 255, 255, 0.09)',
    free: '#888888',
    locked: '#00e676',
    occupied: '#ff1744',
    signalRed: '#ff1744',
    signalGreen: '#00e676',
    platform: '#94a3b8',
    portal: '#fbbf24',
    indicator: '#ffb300',
    label: '#f1f5f9',
    hover: '#38bdf8',
    train: '#facc15'
  };

  function stateColor(tile) {
    if (tile.state === 'occupied') return COLORS.occupied;
    if (tile.state === 'locked') return COLORS.locked;
    return COLORS.free;
  }

  function line(ctx, x1, y1, x2, y2, color, width) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.strokeStyle = color;
    ctx.lineWidth = width || 3;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  function centerPoint(x, y, cell) {
    return { x: x * cell + cell / 2, y: y * cell + cell / 2 };
  }

  function portPoint(x, y, port, cell) {
    const left = x * cell;
    const top = y * cell;
    const cx = left + cell / 2;
    const cy = top + cell / 2;
    switch (port) {
      case 'W': return { x: left, y: cy };
      case 'E': return { x: left + cell, y: cy };
      case 'N': return { x: cx, y: top };
      case 'S': return { x: cx, y: top + cell };
      case 'NW': return { x: left, y: top };
      case 'NE': return { x: left + cell, y: top };
      case 'SW': return { x: left, y: top + cell };
      case 'SE': return { x: left + cell, y: top + cell };
      default: return { x: cx, y: cy };
    }
  }

  function drawLabel(ctx, text, x, y, cell) {
    if (!text) return;
    ctx.save();
    ctx.font = '8px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textBaseline = 'top';
    const width = Math.min(cell * 3, ctx.measureText(text).width + 4);
    ctx.fillStyle = 'rgba(12, 12, 12, 0.82)';
    ctx.fillRect(x * cell + 1, y * cell + 1, width, 10);
    ctx.fillStyle = COLORS.label;
    ctx.fillText(text, x * cell + 3, y * cell + 2, width - 2);
    ctx.restore();
  }

  function drawStraight(ctx, tile, x, y, cell, color) {
    const start = portPoint(x, y, 'W', cell);
    const end = portPoint(x, y, 'E', cell);
    line(ctx, start.x, start.y, end.x, end.y, color, 3);
    if (tile.type === 'platform') {
      ctx.fillStyle = COLORS.platform;
      ctx.fillRect(x * cell + 2, y * cell + 3, cell - 4, 5);
    }
    drawLabel(ctx, tile.label, x, y, cell);
  }

  function drawDiagonal(ctx, tile, x, y, cell, color) {
    const pair = tile.type === 'diag_up' ? ['SW', 'NE'] : ['NW', 'SE'];
    const start = portPoint(x, y, pair[0], cell);
    const end = portPoint(x, y, pair[1], cell);
    line(ctx, start.x, start.y, end.x, end.y, color, 3);
    drawLabel(ctx, tile.label, x, y, cell);
  }

  function drawSignal(ctx, tile, x, y, cell, color) {
    const start = portPoint(x, y, 'W', cell);
    const end = portPoint(x, y, 'E', cell);
    line(ctx, start.x, start.y, end.x, end.y, color, 3);
    const center = centerPoint(x, y, cell);
    const above = tile.type === 'signal_right';
    const mastEnd = above ? center.y - 8 : center.y + 8;
    line(ctx, center.x, center.y, center.x, mastEnd, '#cbd5e1', 2);
    ctx.beginPath();
    ctx.arc(center.x, mastEnd, 4, 0, Math.PI * 2);
    ctx.fillStyle = tile.signalAspect === 'green' ? COLORS.signalGreen : COLORS.signalRed;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#0b0b0b';
    ctx.stroke();
    drawLabel(ctx, tile.label, x, y, cell);
  }

  function drawSwitch(ctx, tile, x, y, cell, color) {
    const definition = GridModel.SWITCH_DEFS[tile.type];
    if (!definition) return;
    const center = centerPoint(x, y, cell);
    const stemEnd = portPoint(x, y, definition.stem, cell);
    const straightEnd = portPoint(x, y, definition.straightExit, cell);
    const divergingEnd = portPoint(x, y, definition.divergingExit, cell);
    const alignedDiverging = tile.switchPosition === 'diverging';
    const activeEnd = alignedDiverging ? divergingEnd : straightEnd;
    const inactiveEnd = alignedDiverging ? straightEnd : divergingEnd;

    line(ctx, stemEnd.x, stemEnd.y, center.x, center.y, color, 3);
    line(ctx, center.x, center.y, activeEnd.x, activeEnd.y, color, 3);

    const gapStart = {
      x: center.x + (inactiveEnd.x - center.x) * 0.56,
      y: center.y + (inactiveEnd.y - center.y) * 0.56
    };
    line(ctx, inactiveEnd.x, inactiveEnd.y, gapStart.x, gapStart.y, 'rgba(136, 136, 136, 0.42)', 3);

    const indicatorPoint = {
      x: center.x + (inactiveEnd.x - center.x) * 0.78,
      y: center.y + (inactiveEnd.y - center.y) * 0.78
    };
    ctx.fillStyle = COLORS.indicator;
    ctx.fillRect(indicatorPoint.x - 2.5, indicatorPoint.y - 2.5, 5, 5);
    ctx.strokeStyle = '#111111';
    ctx.lineWidth = 1;
    ctx.strokeRect(indicatorPoint.x - 2.5, indicatorPoint.y - 2.5, 5, 5);

    ctx.save();
    ctx.font = '7px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = alignedDiverging ? '#38bdf8' : COLORS.indicator;
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'right';
    ctx.fillText(alignedDiverging ? 'D' : 'S', (x + 1) * cell - 2, (y + 1) * cell - 1);
    ctx.restore();
    drawLabel(ctx, tile.label, x, y, cell);
  }

  function drawPortal(ctx, tile, x, y, cell, color, grid, cols, rows) {
    const center = centerPoint(x, y, cell);
    GridModel.PORT_ORDER.forEach(port => {
      const vector = GridModel.PORT_VECTORS[port];
      const neighbor = GridModel.getTile(grid, x + vector[0], y + vector[1]);
      if (!neighbor || neighbor.type === 'empty') return;
      if (!GridModel.portAccepts(neighbor, GridModel.OPPOSITE[port], true)) return;
      const point = portPoint(x, y, port, cell);
      line(ctx, center.x, center.y, point.x, point.y, color, 3);
    });
    ctx.beginPath();
    ctx.arc(center.x, center.y, 5, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.background;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(center.x, center.y, 2, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.portal;
    ctx.fill();
    drawLabel(ctx, tile.label, x, y, cell);
  }

  function drawTile(ctx, tile, x, y, cell, grid, cols, rows) {
    const color = stateColor(tile);
    if (tile.type === 'straight_h' || tile.type === 'platform') drawStraight(ctx, tile, x, y, cell, color);
    else if (tile.type === 'diag_up' || tile.type === 'diag_down') drawDiagonal(ctx, tile, x, y, cell, color);
    else if (tile.type === 'signal_right' || tile.type === 'signal_left') drawSignal(ctx, tile, x, y, cell, color);
    else if (GridModel.isSwitchType(tile.type)) drawSwitch(ctx, tile, x, y, cell, color);
    else if (tile.type === 'entry_exit') drawPortal(ctx, tile, x, y, cell, color, grid, cols, rows);
  }

  function drawTrains(ctx, trains, cell) {
    if (!trains || !trains.length) return;
    trains.forEach(train => {
      const tiles = train.route.tiles;
      const from = tiles[train.index];
      const to = tiles[train.index + 1] || from;
      const start = centerPoint(from.x, from.y, cell);
      const end = centerPoint(to.x, to.y, cell);
      const x = start.x + (end.x - start.x) * train.progress;
      const y = start.y + (end.y - start.y) * train.progress;
      ctx.beginPath();
      ctx.arc(x, y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.train;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#111111';
      ctx.stroke();
    });
  }

  function render(canvas, grid, cols, rows, options) {
    const settings = options || {};
    const cell = GridModel.CELL_SIZE;
    const width = cols * cell;
    const height = rows * cell;
    const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
    const pixelWidth = Math.round(width * dpr);
    const pixelHeight = Math.round(height * dpr);
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = COLORS.background;
    ctx.fillRect(0, 0, width, height);

    if (settings.showGrid !== false) {
      for (let x = 0; x <= cols; x += 1) {
        line(ctx, x * cell + 0.5, 0, x * cell + 0.5, height, x % 6 === 0 ? COLORS.gridMajor : COLORS.grid, 1);
      }
      for (let y = 0; y <= rows; y += 1) {
        line(ctx, 0, y * cell + 0.5, width, y * cell + 0.5, y % 6 === 0 ? COLORS.gridMajor : COLORS.grid, 1);
      }
    }

    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        const tile = grid[y][x];
        if (tile && tile.type !== 'empty') drawTile(ctx, tile, x, y, cell, grid, cols, rows);
      }
    }

    drawTrains(ctx, settings.trains, cell);

    if (settings.hover) {
      const hover = settings.hover;
      if (hover.x >= 0 && hover.x < cols && hover.y >= 0 && hover.y < rows) {
        ctx.strokeStyle = COLORS.hover;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(hover.x * cell + 1, hover.y * cell + 1, cell - 2, cell - 2);
      }
    }
  }

  return {
    COLORS: COLORS,
    render: render,
    stateColor: stateColor,
    centerPoint: centerPoint,
    portPoint: portPoint
  };
});
