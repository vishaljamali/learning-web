(function () {
  'use strict';
  const model = window.GridModel;
  const renderer = window.GridRenderer;

  const canvas = document.getElementById('gridCanvas');
  const palette = document.getElementById('palette');
  const colsInput = document.getElementById('colsInput');
  const rowsInput = document.getElementById('rowsInput');
  const statusText = document.getElementById('statusText');
  const stateReadout = document.getElementById('stateReadout');
  const popover = document.getElementById('tilePopover');
  const popoverTitle = document.getElementById('popoverTitle');
  const popoverLabel = document.getElementById('tileLabelInput');
  const popoverScale = document.getElementById('tileScaleInput');
  const popoverError = document.getElementById('popoverError');
  const gridToggle = document.getElementById('gridToggle');
  const importInput = document.getElementById('importInput');
  const errorBanner = document.getElementById('errorBanner');

  const BASE_SEGMENT_MS = 300;
  let animationFrame = null;
  let lastFrameTime = 0;

  const state = {
    cols: model.DEFAULT_COLS,
    rows: model.DEFAULT_ROWS,
    grid: model.createGrid(model.DEFAULT_COLS, model.DEFAULT_ROWS),
    mode: 'edit',
    tool: 'straight_h',
    showGrid: true,
    hover: null,
    painting: false,
    lastCell: null,
    popoverCell: null,
    trains: [],
    route: null,
    lastRoute: null,
    message: '',
    errors: []
  };

  function setMessage(text) {
    state.message = text;
    statusText.textContent = text;
  }

  function showError(error) {
    const text = error && error.message ? error.message : String(error);
    state.errors.push(text);
    errorBanner.textContent = 'Editor error: ' + text;
    errorBanner.hidden = false;
  }

  function tileAt(x, y) {
    return model.getTile(state.grid, x, y);
  }

  function updateReadout() {
    const counts = model.countStates(state.grid);
    const freeTracks = counts.total - counts.locked - counts.occupied;
    stateReadout.textContent = 'Grid ' + state.cols + '×' + state.rows +
      ' · Tiles ' + counts.total +
      ' · Free ' + freeTracks +
      ' · Locked ' + counts.locked +
      ' · Occupied ' + counts.occupied +
      ' · Switches ' + counts.switches +
      ' · Signals ' + counts.signals +
      ' · Portals ' + counts.portals;
  }

  function render() {
    renderer.render(canvas, state.grid, state.cols, state.rows, {
      showGrid: state.showGrid,
      hover: state.mode === 'edit' ? state.hover : null,
      trains: state.trains
    });
    updateReadout();
  }

  function cellFromEvent(event) {
    const rect = canvas.getBoundingClientRect();
    const x = Math.floor((event.clientX - rect.left) / rect.width * state.cols);
    const y = Math.floor((event.clientY - rect.top) / rect.height * state.rows);
    return { x: Math.max(0, Math.min(state.cols - 1, x)), y: Math.max(0, Math.min(state.rows - 1, y)) };
  }

  function paintCell(x, y) {
    if (state.mode !== 'edit' || !model.inBounds(state.grid, x, y)) return false;
    const current = state.grid[y][x];
    if (state.tool === 'empty') {
      if (current.type === 'empty') return false;
      state.grid[y][x] = model.emptyTile();
      return true;
    }
    if (current.type === state.tool) return false;
    state.grid[y][x] = model.createTile(state.tool);
    return true;
  }

  function paintLine(from, to) {
    let x0 = from.x;
    let y0 = from.y;
    const x1 = to.x;
    const y1 = to.y;
    const dx = Math.abs(x1 - x0);
    const dy = Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let error = dx - dy;
    let changed = false;
    while (true) {
      changed = paintCell(x0, y0) || changed;
      if (x0 === x1 && y0 === y1) break;
      const doubled = 2 * error;
      if (doubled > -dy) { error -= dy; x0 += sx; }
      if (doubled < dx) { error += dx; y0 += sy; }
    }
    return changed;
  }

  function selectTool(type) {
    if (state.mode !== 'edit') setMode('edit');
    state.tool = type;
    palette.querySelectorAll('.tool-button').forEach(button => {
      button.classList.toggle('active', button.dataset.type === type);
    });
    const meta = model.TOOLS.find(tool => tool.type === type);
    setMessage('Edit tool: ' + (meta ? meta.name : type) + '. Left-click or drag on the grid. Right-click a tile to edit its label and scaleFactor.');
  }

  function toolIcon(type) {
    const stroke = '#cbd5e1';
    const common = 'fill="none" stroke="' + stroke + '" stroke-width="2.2" stroke-linecap="round"';
    if (type === 'empty') return '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="16" height="16" rx="2" ' + common + ' opacity="0.45"/><line x1="6" y1="6" x2="18" y2="18" ' + common + '/><line x1="18" y1="6" x2="6" y2="18" ' + common + '/></svg>';
    if (type === 'straight_h') return '<svg viewBox="0 0 24 24"><line x1="1" y1="12" x2="23" y2="12" ' + common + '/></svg>';
    if (type === 'diag_up') return '<svg viewBox="0 0 24 24"><line x1="3" y1="21" x2="21" y2="3" ' + common + '/></svg>';
    if (type === 'diag_down') return '<svg viewBox="0 0 24 24"><line x1="3" y1="3" x2="21" y2="21" ' + common + '/></svg>';
    if (type === 'switch_up_right') return '<svg viewBox="0 0 24 24"><line x1="1" y1="14" x2="23" y2="14" ' + common + '/><line x1="12" y1="14" x2="23" y2="3" ' + common + '/><rect x="4" y="4" width="4" height="4" fill="#ffb300"/></svg>';
    if (type === 'switch_down_right') return '<svg viewBox="0 0 24 24"><line x1="1" y1="10" x2="23" y2="10" ' + common + '/><line x1="12" y1="10" x2="23" y2="21" ' + common + '/><rect x="4" y="16" width="4" height="4" fill="#ffb300"/></svg>';
    if (type === 'switch_up_left') return '<svg viewBox="0 0 24 24"><line x1="1" y1="14" x2="23" y2="14" ' + common + '/><line x1="12" y1="14" x2="1" y2="3" ' + common + '/><rect x="16" y="4" width="4" height="4" fill="#ffb300"/></svg>';
    if (type === 'switch_down_left') return '<svg viewBox="0 0 24 24"><line x1="1" y1="10" x2="23" y2="10" ' + common + '/><line x1="12" y1="10" x2="1" y2="21" ' + common + '/><rect x="16" y="16" width="4" height="4" fill="#ffb300"/></svg>';
    if (type === 'signal_right') return '<svg viewBox="0 0 24 24"><line x1="1" y1="15" x2="23" y2="15" ' + common + '/><line x1="15" y1="15" x2="15" y2="7" ' + common + '/><circle cx="15" cy="6" r="3" fill="#ff1744"/></svg>';
    if (type === 'signal_left') return '<svg viewBox="0 0 24 24"><line x1="1" y1="9" x2="23" y2="9" ' + common + '/><line x1="9" y1="9" x2="9" y2="17" ' + common + '/><circle cx="9" cy="18" r="3" fill="#ff1744"/></svg>';
    if (type === 'platform') return '<svg viewBox="0 0 24 24"><line x1="1" y1="16" x2="23" y2="16" ' + common + '/><rect x="3" y="7" width="18" height="5" fill="#94a3b8"/></svg>';
    return '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" ' + common + ' stroke="#fbbf24"/><circle cx="12" cy="12" r="2" fill="#fbbf24"/><line x1="1" y1="12" x2="6" y2="12" ' + common + ' stroke="#fbbf24"/><line x1="18" y1="12" x2="23" y2="12" ' + common + ' stroke="#fbbf24"/></svg>';
  }

  function buildPalette() {
    palette.replaceChildren();
    model.TOOLS.forEach(tool => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'tool-button';
      button.dataset.type = tool.type;
      button.title = tool.name;
      button.innerHTML = toolIcon(tool.type) + '<span>' + tool.name + '</span>';
      button.addEventListener('click', () => selectTool(tool.type));
      palette.appendChild(button);
    });
  }

  function hidePopover() {
    popover.hidden = true;
    state.popoverCell = null;
  }

  function openPopover(cell, tile, clientX, clientY) {
    state.popoverCell = { x: cell.x, y: cell.y };
    popoverTitle.textContent = tile.type + ' at (' + cell.x + ', ' + cell.y + ')';
    popoverLabel.value = tile.label || '';
    popoverScale.value = String(tile.scaleFactor || 1);
    popoverError.textContent = '';
    popover.hidden = false;
    const width = 228;
    const left = Math.max(8, Math.min(window.innerWidth - width - 8, clientX + 8));
    const top = Math.max(8, Math.min(window.innerHeight - 180, clientY + 8));
    popover.style.left = left + 'px';
    popover.style.top = top + 'px';
    popoverLabel.focus();
    popoverLabel.select();
  }

  function savePopover() {
    if (!state.popoverCell) return;
    const tile = tileAt(state.popoverCell.x, state.popoverCell.y);
    if (!tile || tile.type === 'empty') { hidePopover(); return; }
    const scale = Number(popoverScale.value);
    if (!Number.isInteger(scale) || scale < 1 || scale > 99) {
      popoverError.textContent = 'scaleFactor must be a whole number from 1 to 99.';
      return;
    }
    tile.label = popoverLabel.value.trim().slice(0, 24);
    tile.scaleFactor = scale;
    hidePopover();
    render();
    setMessage('Tile (' + state.popoverCellHint + ') updated: label "' + tile.label + '", scaleFactor ' + tile.scaleFactor + '.');
  }

  function stopAnimation() {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    animationFrame = null;
  }

  function clearSimulationState(resetGrid) {
    stopAnimation();
    state.trains = [];
    state.route = null;
    if (resetGrid) model.resetTransientStates(state.grid);
  }

  function setMode(mode) {
    if (mode === state.mode) return;
    hidePopover();
    clearSimulationState(true);
    state.mode = mode;
    document.getElementById('modeEdit').classList.toggle('active', mode === 'edit');
    document.getElementById('modeSim').classList.toggle('active', mode === 'simulate');
    document.getElementById('modeEdit').setAttribute('aria-pressed', mode === 'edit' ? 'true' : 'false');
    document.getElementById('modeSim').setAttribute('aria-pressed', mode === 'simulate' ? 'true' : 'false');
    canvas.style.cursor = mode === 'edit' ? 'crosshair' : 'pointer';
    render();
    if (mode === 'edit') setMessage('Edit Mode: left-click or drag to paint. Right-click a placed tile to edit label and scaleFactor.');
    else setMessage('Simulate Mode: click an Entry/Exit portal to start a train. Click switches or signals to change them.');
  }

  function finishTrain() {
    const route = state.trains[0] ? state.trains[0].route : state.route;
    if (route) {
      route.tiles.forEach(pos => {
        const tile = tileAt(pos.x, pos.y);
        if (tile) tile.state = 'free';
      });
      state.grid.forEach(row => row.forEach(tile => {
        if (model.isSignalType(tile.type)) tile.signalAspect = 'red';
      }));
      state.lastRoute = route;
    }
    state.trains = [];
    state.route = null;
    animationFrame = null;
    render();
    if (route) setMessage('Train arrived at (' + route.end.x + ', ' + route.end.y + '). Route released and signals restored to red.');
  }

  function tick(now) {
    try {
      if (state.mode !== 'simulate' || !state.trains.length) { animationFrame = null; return; }
      const dt = Math.min(140, now - lastFrameTime);
      lastFrameTime = now;
      const train = state.trains[0];
      const route = train.route;
      const nextPos = route.tiles[train.index + 1];
      if (!nextPos) { finishTrain(); return; }
      const currentPos = route.tiles[train.index];
      const currentTile = tileAt(currentPos.x, currentPos.y);
      const nextTile = tileAt(nextPos.x, nextPos.y);
      const averageScale = ((currentTile ? currentTile.scaleFactor : 1) + (nextTile ? nextTile.scaleFactor : 1)) / 2;
      train.progress += dt / (BASE_SEGMENT_MS * averageScale);
      if (train.progress >= 1) {
        if (currentTile) currentTile.state = 'free';
        train.index += 1;
        train.progress = 0;
        const arrivedPos = route.tiles[train.index];
        const arrivedTile = tileAt(arrivedPos.x, arrivedPos.y);
        if (train.index >= route.tiles.length - 1) {
          if (arrivedTile) arrivedTile.state = 'occupied';
          render();
          finishTrain();
          return;
        }
        if (arrivedTile) arrivedTile.state = 'occupied';
        setMessage('Train running: ' + (route.tiles.length - 1 - train.index) + ' tiles to go. Current tile (' + arrivedPos.x + ', ' + arrivedPos.y + ') occupied.');
      }
      render();
      animationFrame = requestAnimationFrame(tick);
    } catch (error) {
      animationFrame = null;
      showError(error);
      setMessage('Simulation error: ' + error.message);
    }
  }

  function launchTrain(startX, startY) {
    if (state.mode !== 'simulate') setMode('simulate');
    if (state.trains.length) {
      setMessage('A train is already running. Wait for it to finish.');
      return null;
    }
    clearSimulationState(true);
    state.grid.forEach(row => row.forEach(tile => { if (model.isSignalType(tile.type)) tile.signalAspect = 'red'; }));
    const route = model.findRoute(state.grid, startX, startY);
    if (!route) {
      render();
      setMessage('No route from this portal. Connect another Entry/Exit portal with track tiles.');
      return null;
    }
    route.steps.forEach(step => {
      const tile = tileAt(step.x, step.y);
      if (!tile) return;
      if (step.switchPosition && model.isSwitchType(tile.type)) tile.switchPosition = step.switchPosition;
      if (model.isSignalType(tile.type)) tile.signalAspect = 'green';
    });
    route.tiles.forEach((pos, index) => {
      const tile = tileAt(pos.x, pos.y);
      if (!tile || tile.type === 'empty') return;
      tile.state = index === 0 ? 'occupied' : 'locked';
    });
    const train = { id: 'T' + Date.now(), route: route, index: 0, progress: 0 };
    state.trains = [train];
    state.route = route;
    state.lastRoute = route;
    lastFrameTime = performance.now();
    render();
    setMessage('Route locked: ' + route.length + ' tiles. ' + route.switchSettings.length + ' switch setting(s), ' + route.signalTiles.length + ' signal(s) green. Train running.');
    animationFrame = requestAnimationFrame(tick);
    return route;
  }

  function loadDemoLayout() {
    clearSimulationState(false);
    const demo = model.createDemoLayout();
    state.cols = demo.cols;
    state.rows = demo.rows;
    state.grid = demo.grid;
    colsInput.value = String(state.cols);
    rowsInput.value = String(state.rows);
    state.mode = 'edit';
    document.getElementById('modeEdit').classList.add('active');
    document.getElementById('modeSim').classList.remove('active');
    canvas.style.cursor = 'crosshair';
    hidePopover();
    render();
    setMessage('Demo layout loaded: 60×30 grid. Left-click or drag to paint; right-click a tile to edit its label and scaleFactor.');
  }

  function clearGrid() {
    clearSimulationState(false);
    state.grid = model.createGrid(state.cols, state.rows);
    render();
    setMessage('Grid cleared: ' + state.cols + '×' + state.rows + '.');
  }

  function applySize() {
    const cols = Math.trunc(Number(colsInput.value));
    const rows = Math.trunc(Number(rowsInput.value));
    if (!Number.isInteger(cols) || !Number.isInteger(rows) || cols < model.MIN_SIZE || cols > model.MAX_SIZE || rows < model.MIN_SIZE || rows > model.MAX_SIZE) {
      setMessage('Grid size must be whole numbers from ' + model.MIN_SIZE + ' to ' + model.MAX_SIZE + '.');
      return;
    }
    clearSimulationState(false);
    state.grid = model.resizeGrid(state.grid, cols, rows);
    state.cols = cols;
    state.rows = rows;
    colsInput.value = String(cols);
    rowsInput.value = String(rows);
    hidePopover();
    render();
    setMessage('Grid resized to ' + cols + '×' + rows + '.');
  }

  function exportJson() {
    const data = model.exportLayout(state.grid, state.cols, state.rows);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'spdr60-layout.json';
    link.click();
    URL.revokeObjectURL(url);
    setMessage('Exported JSON: ' + state.cols + '×' + state.rows + ', ' + model.countStates(state.grid).total + ' placed tiles.');
  }

  function applyImportedLayout(layout) {
    clearSimulationState(false);
    state.cols = layout.cols;
    state.rows = layout.rows;
    state.grid = layout.grid;
    colsInput.value = String(layout.cols);
    rowsInput.value = String(layout.rows);
    state.mode = 'edit';
    document.getElementById('modeEdit').classList.add('active');
    document.getElementById('modeSim').classList.remove('active');
    canvas.style.cursor = 'crosshair';
    hidePopover();
    render();
    setMessage('Imported layout: ' + layout.cols + '×' + layout.rows + ', ' + model.countStates(state.grid).total + ' placed tiles.');
  }

  canvas.addEventListener('pointerdown', event => {
    if (state.mode !== 'edit' || event.button !== 0) return;
    const cell = cellFromEvent(event);
    state.painting = true;
    state.lastCell = cell;
    paintCell(cell.x, cell.y);
    try { canvas.setPointerCapture(event.pointerId); } catch (error) { /* pointer capture optional */ }
    render();
    event.preventDefault();
  });

  canvas.addEventListener('pointermove', event => {
    const cell = cellFromEvent(event);
    state.hover = cell;
    if (state.mode === 'edit' && state.painting && (event.buttons === 1 || event.buttons === undefined)) {
      if (state.lastCell) paintLine(state.lastCell, cell);
      else paintCell(cell.x, cell.y);
      state.lastCell = cell;
    }
    render();
  });

  window.addEventListener('pointerup', () => {
    state.painting = false;
    state.lastCell = null;
  });

  canvas.addEventListener('pointerleave', () => {
    state.hover = null;
    render();
  });

  canvas.addEventListener('contextmenu', event => {
    event.preventDefault();
    if (state.mode !== 'edit') {
      setMessage('Switch to Edit Mode to edit tile labels and scaleFactor.');
      return;
    }
    const cell = cellFromEvent(event);
    const tile = tileAt(cell.x, cell.y);
    if (!tile || tile.type === 'empty') {
      setMessage('Right-click a placed tile to edit its label and scaleFactor.');
      return;
    }
    tileAt(cell.x, cell.y).state = tileAt(cell.x, cell.y).state;
    openPopover(cell, tile, event.clientX, event.clientY);
  });

  canvas.addEventListener('click', event => {
    if (state.mode !== 'simulate') return;
    const cell = cellFromEvent(event);
    const tile = tileAt(cell.x, cell.y);
    if (!tile || tile.type === 'empty') {
      setMessage('Click an Entry/Exit portal, switch or signal.');
      return;
    }
    if (tile.type === 'entry_exit') { launchTrain(cell.x, cell.y); return; }
    if (state.trains.length) {
      setMessage('Wait for the running train to finish before changing switches or signals.');
      return;
    }
    if (model.isSwitchType(tile.type)) {
      tile.switchPosition = tile.switchPosition === 'diverging' ? 'straight' : 'diverging';
      render();
      setMessage('Switch at (' + cell.x + ', ' + cell.y + ') aligned: ' + tile.switchPosition + '.');
      return;
    }
    if (model.isSignalType(tile.type)) {
      tile.signalAspect = tile.signalAspect === 'green' ? 'red' : 'green';
      render();
      setMessage('Signal ' + (tile.label || '(' + cell.x + ',' + cell.y + ')') + ' aspect: ' + (tile.signalAspect === 'green' ? 'green Hp1' : 'red Hp0') + '.');
      return;
    }
    setMessage('Tile (' + cell.x + ', ' + cell.y + '): ' + tile.type + ' · state ' + tile.state + ' · scaleFactor ' + tile.scaleFactor + '.');
  });

  document.getElementById('modeEdit').addEventListener('click', () => setMode('edit'));
  document.getElementById('modeSim').addEventListener('click', () => setMode('simulate'));
  document.getElementById('applySize').addEventListener('click', applySize);
  document.getElementById('exportBtn').addEventListener('click', exportJson);
  document.getElementById('demoBtn').addEventListener('click', loadDemoLayout);
  document.getElementById('clearBtn').addEventListener('click', clearGrid);
  gridToggle.addEventListener('change', () => { state.showGrid = gridToggle.checked; render(); setMessage('Grid overlay ' + (state.showGrid ? 'shown' : 'hidden') + '.'); });

  importInput.addEventListener('change', event => {
    const file = event.target.files[0];
    if (!file) return;
    file.text().then(text => {
      const layout = model.importLayout(text);
      applyImportedLayout(layout);
    }).catch(error => {
      setMessage('Import failed: ' + error.message);
      errorBanner.textContent = 'Import failed: ' + error.message;
      errorBanner.hidden = false;
    }).finally(() => { event.target.value = ''; });
  });

  document.getElementById('popoverSave').addEventListener('click', savePopover);
  document.getElementById('popoverCancel').addEventListener('click', hidePopover);
  document.getElementById('popoverClear').addEventListener('click', () => {
    if (!state.popoverCell) return;
    const cell = state.popoverCell;
    state.grid[cell.y][cell.x] = model.emptyTile();
    hidePopover();
    render();
    setMessage('Tile at (' + cell.x + ', ' + cell.y + ') cleared.');
  });
  document.addEventListener('pointerdown', event => {
    if (popover.hidden) return;
    if (!popover.contains(event.target)) hidePopover();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') hidePopover();
    if (event.key === 'Enter' && !popover.hidden && event.target && (event.target.id === 'tileLabelInput' || event.target.id === 'tileScaleInput')) savePopover();
  });

  window.addEventListener('error', event => showError(event.error || event.message));

  window.__gridDebug = {
    getState: () => ({
      cols: state.cols, rows: state.rows, mode: state.mode, tool: state.tool, showGrid: state.showGrid,
      trains: state.trains.map(train => ({ index: train.index, progress: train.progress, tiles: train.route.tiles.length })),
      lastRoute: state.lastRoute ? { start: state.lastRoute.start, end: state.lastRoute.end, length: state.lastRoute.length, tiles: state.lastRoute.tiles, steps: state.lastRoute.steps, switchSettings: state.lastRoute.switchSettings, signalTiles: state.lastRoute.signalTiles } : null,
      message: state.message, errors: state.errors.slice()
    }),
    getGrid: () => state.grid,
    getTile: tileAt,
    paint: paintCell,
    setTool: selectTool,
    setMode: setMode,
    launchTrain: launchTrain,
    findRoute: (x, y) => model.findRoute(state.grid, x, y),
    loadDemo: loadDemoLayout,
    clearGrid: clearGrid,
    exportData: () => model.exportLayout(state.grid, state.cols, state.rows),
    importData: input => { const layout = model.importLayout(input); applyImportedLayout(layout); return layout; }
  };

  buildPalette();
  gridToggle.checked = true;
  loadDemoLayout();
  selectTool('straight_h');
})();
