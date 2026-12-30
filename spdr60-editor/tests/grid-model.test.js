const test = require('node:test');
const assert = require('node:assert/strict');
const Model = require('../grid-model.js');

function emptyGrid(cols, rows) {
  return { cols: cols, rows: rows, grid: Model.createGrid(cols, rows) };
}

test('creates a 60x30 grid where every tile has all required fields', () => {
  const layout = Model.createDemoLayout();
  assert.equal(layout.cols, 60);
  assert.equal(layout.rows, 30);
  assert.equal(layout.grid.length, 30);
  assert.equal(layout.grid[0].length, 60);
  const tile = layout.grid[0][0];
  ['type', 'state', 'switchPosition', 'signalAspect', 'label', 'scaleFactor'].forEach(field => {
    assert.ok(Object.prototype.hasOwnProperty.call(tile, field), 'missing ' + field);
  });
  assert.equal(tile.type, 'empty');
  assert.equal(tile.state, 'free');
  assert.equal(tile.scaleFactor, 1);
});

test('creates valid tiles with correct defaults', () => {
  const track = Model.createTile('straight_h');
  assert.equal(track.switchPosition, null);
  assert.equal(track.signalAspect, null);
  const sw = Model.createTile('switch_down_left');
  assert.equal(sw.switchPosition, 'straight');
  const sig = Model.createTile('signal_right');
  assert.equal(sig.signalAspect, 'red');
  assert.throws(() => Model.createTile('banana'), /Unknown tile type/);
  const portal = Model.createTile('entry_exit', { label: 'E1', scaleFactor: 3 });
  assert.equal(portal.label, 'E1');
  assert.equal(portal.scaleFactor, 3);
});

test('resizes the grid and preserves existing tiles', () => {
  const grid = Model.createGrid(10, 10);
  Model.setTile(grid, 2, 3, Model.createTile('platform', { label: 'P1' }));
  const bigger = Model.resizeGrid(grid, 12, 14);
  assert.equal(bigger.length, 14);
  assert.equal(bigger[0].length, 12);
  assert.equal(bigger[3][2].type, 'platform');
  assert.equal(bigger[3][2].label, 'P1');
});

test('exports and imports JSON with labels, scale factor, switch and signal state', () => {
  const grid = Model.createGrid(8, 8);
  Model.setTile(grid, 1, 1, Model.createTile('switch_up_right', { switchPosition: 'diverging', label: 'W1', scaleFactor: 5 }));
  Model.setTile(grid, 2, 2, Model.createTile('signal_left', { signalAspect: 'green', label: 'S2' }));
  const exported = Model.exportLayout(grid, 8, 8);
  assert.equal(exported.format, 'spdr60-grid-layout');
  assert.equal(exported.cols, 8);
  const imported = Model.importLayout(JSON.stringify(exported));
  assert.equal(imported.grid[1][1].type, 'switch_up_right');
  assert.equal(imported.grid[1][1].switchPosition, 'diverging');
  assert.equal(imported.grid[1][1].label, 'W1');
  assert.equal(imported.grid[1][1].scaleFactor, 5);
  assert.equal(imported.grid[2][2].signalAspect, 'green');
  assert.throws(() => Model.importLayout('{bad json'), /valid JSON/);
  assert.throws(() => Model.importLayout({ cols: 4, rows: 4, grid: [] }), /row count/);
  assert.throws(() => Model.importLayout({ cols: 2, rows: 2, grid: [[{}, {}], [{}, {}]] }), /Grid size/);
});

test('finds a straight route through a switch with straight alignment', () => {
  const layout = emptyGrid(8, 8);
  Model.setTile(layout.grid, 0, 5, Model.createTile('entry_exit', { label: 'A' }));
  Model.setTile(layout.grid, 1, 5, Model.createTile('straight_h'));
  Model.setTile(layout.grid, 2, 5, Model.createTile('switch_up_right'));
  Model.setTile(layout.grid, 3, 5, Model.createTile('straight_h'));
  Model.setTile(layout.grid, 4, 5, Model.createTile('entry_exit', { label: 'B' }));
  const route = Model.findRoute(layout.grid, 0, 5);
  assert.ok(route);
  assert.deepEqual(route.end, { x: 4, y: 5 });
  assert.equal(route.tiles.length, 5);
  assert.deepEqual(route.switchSettings, [{ x: 2, y: 5, position: 'straight' }]);
});

test('finds a diverging route through diagonal tiles', () => {
  const layout = emptyGrid(10, 10);
  Model.setTile(layout.grid, 0, 5, Model.createTile('entry_exit', { label: 'A' }));
  Model.setTile(layout.grid, 1, 5, Model.createTile('straight_h'));
  Model.setTile(layout.grid, 2, 5, Model.createTile('switch_up_right'));
  Model.setTile(layout.grid, 3, 4, Model.createTile('diag_up'));
  Model.setTile(layout.grid, 4, 3, Model.createTile('diag_up'));
  Model.setTile(layout.grid, 5, 2, Model.createTile('entry_exit', { label: 'B' }));
  const route = Model.findRoute(layout.grid, 0, 5);
  assert.ok(route);
  assert.deepEqual(route.end, { x: 5, y: 2 });
  assert.deepEqual(route.switchSettings, [{ x: 2, y: 5, position: 'diverging' }]);
  assert.equal(route.tiles.length, 6);
});

test('demonstration layout has a route through signals, platform and a switch', () => {
  const layout = Model.createDemoLayout();
  const route = Model.findRoute(layout.grid, 2, 7);
  assert.ok(route);
  assert.deepEqual(route.end, { x: 28, y: 7 });
  assert.deepEqual(route.switchSettings, [{ x: 11, y: 7, position: 'straight' }]);
  assert.deepEqual(route.signalTiles, [{ x: 7, y: 7 }, { x: 24, y: 7 }]);
  assert.ok(route.tiles.some(pos => pos.x === 15 && pos.y === 7));
  assert.equal(layout.grid[7][15].label, 'Platform 1');
  assert.equal(layout.grid[7][15].scaleFactor, 2);
  assert.equal(route.tiles.length, 27);
});

test('returns null when no portal destination is connected', () => {
  const layout = emptyGrid(8, 8);
  Model.setTile(layout.grid, 0, 5, Model.createTile('entry_exit'));
  Model.setTile(layout.grid, 1, 5, Model.createTile('straight_h'));
  assert.equal(Model.findRoute(layout.grid, 0, 5), null);
});

test('resets transient states while preserving tile settings', () => {
  const layout = Model.createDemoLayout();
  layout.grid[7][7].state = 'occupied';
  layout.grid[7][7].signalAspect = 'green';
  layout.grid[7][11].switchPosition = 'diverging';
  Model.resetTransientStates(layout.grid);
  assert.equal(layout.grid[7][7].state, 'free');
  assert.equal(layout.grid[7][7].signalAspect, 'red');
  assert.equal(layout.grid[7][11].switchPosition, 'diverging');
  const counts = Model.countStates(layout.grid);
  assert.equal(counts.locked, 0);
  assert.equal(counts.occupied, 0);
  assert.equal(counts.switches, 1);
  assert.equal(counts.signals, 2);
  assert.equal(counts.portals, 2);
});
