(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.GridModel = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const DEFAULT_COLS = 60;
  const DEFAULT_ROWS = 30;
  const CELL_SIZE = 24;
  const MIN_SIZE = 4;
  const MAX_SIZE = 120;

  const PORT_VECTORS = {
    N: [0, -1], NE: [1, -1], E: [1, 0], SE: [1, 1],
    S: [0, 1], SW: [-1, 1], W: [-1, 0], NW: [-1, -1]
  };
  const OPPOSITE = { N: 'S', NE: 'SW', E: 'W', SE: 'NW', S: 'N', SW: 'NE', W: 'E', NW: 'SE' };
  const PORT_ORDER = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];

  const SWITCH_DEFS = {
    switch_up_right: { stem: 'W', straightExit: 'E', divergingExit: 'NE' },
    switch_down_right: { stem: 'W', straightExit: 'E', divergingExit: 'SE' },
    switch_up_left: { stem: 'E', straightExit: 'W', divergingExit: 'NW' },
    switch_down_left: { stem: 'E', straightExit: 'W', divergingExit: 'SW' }
  };

  const TILE_TYPES = [
    'empty', 'straight_h', 'diag_up', 'diag_down',
    'switch_up_right', 'switch_down_right', 'switch_up_left', 'switch_down_left',
    'signal_right', 'signal_left', 'platform', 'entry_exit'
  ];
  const TILE_TYPE_SET = new Set(TILE_TYPES);

  const TOOLS = [
    { type: 'empty', name: 'Erase' },
    { type: 'straight_h', name: 'Horizontal' },
    { type: 'diag_up', name: 'Diagonal /' },
    { type: 'diag_down', name: 'Diagonal \\' },
    { type: 'switch_up_right', name: 'Switch ↗' },
    { type: 'switch_down_right', name: 'Switch ↘' },
    { type: 'switch_up_left', name: 'Switch ↖' },
    { type: 'switch_down_left', name: 'Switch ↙' },
    { type: 'signal_right', name: 'Signal →' },
    { type: 'signal_left', name: 'Signal ←' },
    { type: 'platform', name: 'Platform' },
    { type: 'entry_exit', name: 'Entry/Exit' }
  ];

  function isSwitchType(type) { return Boolean(SWITCH_DEFS[type]); }
  function isSignalType(type) { return type === 'signal_right' || type === 'signal_left'; }
  function isTrackType(type) {
    return TILE_TYPE_SET.has(type) && type !== 'empty';
  }

  function emptyTile() {
    return {
      type: 'empty',
      state: 'free',
      switchPosition: null,
      signalAspect: null,
      label: '',
      scaleFactor: 1
    };
  }

  function createTile(type, options) {
    if (!TILE_TYPE_SET.has(type)) throw new Error('Unknown tile type: ' + type);
    const extra = options || {};
    const tile = emptyTile();
    tile.type = type;
    if (isSwitchType(type)) tile.switchPosition = 'straight';
    if (isSignalType(type)) tile.signalAspect = 'red';
    if (typeof extra.label === 'string') tile.label = extra.label.slice(0, 24);
    if (Number.isInteger(extra.scaleFactor) && extra.scaleFactor >= 1) tile.scaleFactor = Math.min(99, extra.scaleFactor);
    if (extra.state === 'locked' || extra.state === 'occupied') tile.state = extra.state;
    if (isSwitchType(type) && extra.switchPosition === 'diverging') tile.switchPosition = 'diverging';
    if (isSignalType(type) && extra.signalAspect === 'green') tile.signalAspect = 'green';
    return tile;
  }

  function cloneTile(tile) {
    return {
      type: tile.type,
      state: tile.state,
      switchPosition: tile.switchPosition,
      signalAspect: tile.signalAspect,
      label: tile.label,
      scaleFactor: tile.scaleFactor
    };
  }

  function createGrid(cols, rows) {
    const width = Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.trunc(cols || DEFAULT_COLS)));
    const height = Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.trunc(rows || DEFAULT_ROWS)));
    const grid = [];
    for (let y = 0; y < height; y += 1) {
      const row = [];
      for (let x = 0; x < width; x += 1) row.push(emptyTile());
      grid.push(row);
    }
    return grid;
  }

  function resizeGrid(grid, newCols, newRows) {
    const cols = Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.trunc(newCols)));
    const rows = Math.max(MIN_SIZE, Math.min(MAX_SIZE, Math.trunc(newRows)));
    const next = createGrid(cols, rows);
    for (let y = 0; y < rows; y += 1) {
      for (let x = 0; x < cols; x += 1) {
        if (grid[y] && grid[y][x]) next[y][x] = cloneTile(grid[y][x]);
      }
    }
    return next;
  }

  function inBounds(grid, x, y) {
    return Number.isInteger(x) && Number.isInteger(y) && y >= 0 && y < grid.length && x >= 0 && x < grid[y].length;
  }

  function getTile(grid, x, y) {
    if (!inBounds(grid, x, y)) return null;
    return grid[y][x];
  }

  function setTile(grid, x, y, tile) {
    if (!inBounds(grid, x, y)) return false;
    grid[y][x] = tile;
    return true;
  }

  function getPortPairs(tile, flexible) {
    if (!tile || tile.type === 'empty' || tile.type === 'entry_exit') return [];
    if (tile.type === 'straight_h' || tile.type === 'platform' || isSignalType(tile.type)) return [['W', 'E']];
    if (tile.type === 'diag_up') return [['SW', 'NE']];
    if (tile.type === 'diag_down') return [['NW', 'SE']];
    const def = SWITCH_DEFS[tile.type];
    if (!def) return [];
    const straightPair = [def.stem, def.straightExit];
    const divergingPair = [def.stem, def.divergingExit];
    if (flexible) return [straightPair, divergingPair];
    return [tile.switchPosition === 'diverging' ? divergingPair : straightPair];
  }

  function portAccepts(tile, port, flexible) {
    if (!tile || tile.type === 'empty') return false;
    if (tile.type === 'entry_exit') return PORT_ORDER.includes(port);
    return getPortPairs(tile, Boolean(flexible)).some(pair => pair.includes(port));
  }

  function buildRoute(grid, start, end, steps, tiles) {
    const switchSettings = [];
    const signalTiles = [];
    steps.forEach(step => {
      const tile = getTile(grid, step.x, step.y);
      if (step.switchPosition) switchSettings.push({ x: step.x, y: step.y, position: step.switchPosition });
      if (tile && isSignalType(tile.type)) signalTiles.push({ x: step.x, y: step.y });
    });
    return {
      start: { x: start.x, y: start.y },
      end: { x: end.x, y: end.y },
      tiles: tiles,
      steps: steps,
      switchSettings: switchSettings,
      signalTiles: signalTiles,
      length: tiles.length
    };
  }

  function findRoute(grid, startX, startY) {
    const start = getTile(grid, startX, startY);
    if (!start || start.type !== 'entry_exit') return null;
    const queue = [];
    const visited = new Set();

    for (const port of PORT_ORDER) {
      const vector = PORT_VECTORS[port];
      const nx = startX + vector[0];
      const ny = startY + vector[1];
      const neighbor = getTile(grid, nx, ny);
      if (!neighbor || neighbor.type === 'empty') continue;
      const entryPort = OPPOSITE[port];
      if (!portAccepts(neighbor, entryPort, true)) continue;
      if (neighbor.type === 'entry_exit') {
        return buildRoute(grid, { x: startX, y: startY }, { x: nx, y: ny }, [], [{ x: startX, y: startY }, { x: nx, y: ny }]);
      }
      const key = nx + ',' + ny + ',' + entryPort;
      if (visited.has(key)) continue;
      visited.add(key);
      queue.push({
        x: nx, y: ny, entryPort: entryPort,
        tiles: [{ x: startX, y: startY }, { x: nx, y: ny }],
        steps: []
      });
    }

    while (queue.length) {
      const state = queue.shift();
      const tile = getTile(grid, state.x, state.y);
      if (!tile) continue;
      const pairs = getPortPairs(tile, true).filter(pair => pair.includes(state.entryPort));
      for (const pair of pairs) {
        const exitPort = pair[0] === state.entryPort ? pair[1] : pair[0];
        const vector = PORT_VECTORS[exitPort];
        const nx = state.x + vector[0];
        const ny = state.y + vector[1];
        const neighbor = getTile(grid, nx, ny);
        if (!neighbor || neighbor.type === 'empty') continue;
        const entryPort = OPPOSITE[exitPort];
        if (!portAccepts(neighbor, entryPort, true)) continue;
        let switchPosition = null;
        if (isSwitchType(tile.type)) {
          const def = SWITCH_DEFS[tile.type];
          switchPosition = pair.includes(def.straightExit) ? 'straight' : 'diverging';
        }
        const step = {
          x: state.x, y: state.y,
          entryPort: state.entryPort, exitPort: exitPort,
          pair: pair, switchPosition: switchPosition
        };
        const tiles = state.tiles.concat([{ x: nx, y: ny }]);
        const steps = state.steps.concat([step]);
        if (neighbor.type === 'entry_exit') {
          return buildRoute(grid, { x: startX, y: startY }, { x: nx, y: ny }, steps, tiles);
        }
        const key = nx + ',' + ny + ',' + entryPort;
        if (visited.has(key)) continue;
        visited.add(key);
        queue.push({ x: nx, y: ny, entryPort: entryPort, tiles: tiles, steps: steps });
      }
    }
    return null;
  }

  function normalizeTile(raw) {
    if (!raw || typeof raw !== 'object') throw new Error('Tile must be an object.');
    if (!TILE_TYPE_SET.has(raw.type)) throw new Error('Unknown tile type: ' + String(raw.type));
    const tile = createTile(raw.type);
    if (raw.state === 'locked' || raw.state === 'occupied') tile.state = raw.state;
    if (isSwitchType(tile.type)) tile.switchPosition = raw.switchPosition === 'diverging' ? 'diverging' : 'straight';
    if (isSignalType(tile.type)) tile.signalAspect = raw.signalAspect === 'green' ? 'green' : 'red';
    if (typeof raw.label === 'string') tile.label = raw.label.slice(0, 24);
    const scale = Number(raw.scaleFactor);
    tile.scaleFactor = Number.isInteger(scale) && scale >= 1 ? Math.min(99, scale) : 1;
    return tile;
  }

  function exportLayout(grid, cols, rows) {
    return {
      format: 'spdr60-grid-layout',
      version: 1,
      cols: cols,
      rows: rows,
      cellSize: CELL_SIZE,
      grid: grid.map(row => row.map(tile => cloneTile(tile)))
    };
  }

  function importLayout(input) {
    let data = input;
    if (typeof input === 'string') {
      try { data = JSON.parse(input); } catch (error) { throw new Error('Import is not valid JSON.'); }
    }
    if (!data || typeof data !== 'object') throw new Error('Layout must be a JSON object.');
    const cols = Math.trunc(Number(data.cols));
    const rows = Math.trunc(Number(data.rows));
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < MIN_SIZE || cols > MAX_SIZE || rows < MIN_SIZE || rows > MAX_SIZE) {
      throw new Error('Grid size must be between ' + MIN_SIZE + ' and ' + MAX_SIZE + ' columns and rows.');
    }
    if (!Array.isArray(data.grid) || data.grid.length !== rows) throw new Error('Grid row count does not match rows.');
    const grid = [];
    for (let y = 0; y < rows; y += 1) {
      if (!Array.isArray(data.grid[y]) || data.grid[y].length !== cols) throw new Error('Grid column count does not match cols on row ' + y + '.');
      grid.push(data.grid[y].map(normalizeTile));
    }
    return { cols: cols, rows: rows, grid: grid };
  }

  function resetTransientStates(grid) {
    grid.forEach(row => row.forEach(tile => {
      tile.state = 'free';
      if (isSignalType(tile.type)) tile.signalAspect = 'red';
    }));
  }

  function countStates(grid) {
    const counts = { free: 0, locked: 0, occupied: 0, total: 0, switches: 0, signals: 0, portals: 0 };
    grid.forEach(row => row.forEach(tile => {
      if (tile.type !== 'empty') counts.total += 1;
      counts[tile.state] += 1;
      if (isSwitchType(tile.type)) counts.switches += 1;
      if (isSignalType(tile.type)) counts.signals += 1;
      if (tile.type === 'entry_exit') counts.portals += 1;
    }));
    return counts;
  }

  function createDemoLayout() {
    const cols = DEFAULT_COLS;
    const rows = DEFAULT_ROWS;
    const grid = createGrid(cols, rows);
    const put = (x, y, type, options) => setTile(grid, x, y, createTile(type, options || {}));
    put(2, 7, 'entry_exit', { label: 'E1' });
    for (let x = 3; x <= 6; x += 1) put(x, 7, 'straight_h');
    put(7, 7, 'signal_right', { label: 'S1' });
    for (let x = 8; x <= 10; x += 1) put(x, 7, 'straight_h');
    put(11, 7, 'switch_up_right');
    put(12, 6, 'diag_up');
    put(13, 5, 'diag_up');
    for (let x = 12; x <= 14; x += 1) put(x, 7, 'straight_h');
    for (let x = 15; x <= 18; x += 1) put(x, 7, 'platform', { label: x === 15 ? 'Platform 1' : '', scaleFactor: 2 });
    for (let x = 19; x <= 23; x += 1) put(x, 7, 'straight_h');
    put(24, 7, 'signal_left', { label: 'S2' });
    for (let x = 25; x <= 27; x += 1) put(x, 7, 'straight_h');
    put(28, 7, 'entry_exit', { label: 'E2' });
    return { cols: cols, rows: rows, grid: grid };
  }

  return {
    DEFAULT_COLS: DEFAULT_COLS,
    DEFAULT_ROWS: DEFAULT_ROWS,
    CELL_SIZE: CELL_SIZE,
    MIN_SIZE: MIN_SIZE,
    MAX_SIZE: MAX_SIZE,
    TILE_TYPES: TILE_TYPES,
    TOOLS: TOOLS,
    PORT_VECTORS: PORT_VECTORS,
    OPPOSITE: OPPOSITE,
    PORT_ORDER: PORT_ORDER,
    SWITCH_DEFS: SWITCH_DEFS,
    emptyTile: emptyTile,
    createTile: createTile,
    cloneTile: cloneTile,
    createGrid: createGrid,
    resizeGrid: resizeGrid,
    inBounds: inBounds,
    getTile: getTile,
    setTile: setTile,
    isSwitchType: isSwitchType,
    isSignalType: isSignalType,
    isTrackType: isTrackType,
    getPortPairs: getPortPairs,
    portAccepts: portAccepts,
    findRoute: findRoute,
    normalizeTile: normalizeTile,
    exportLayout: exportLayout,
    importLayout: importLayout,
    resetTransientStates: resetTransientStates,
    countStates: countStates,
    createDemoLayout: createDemoLayout
  };
});
