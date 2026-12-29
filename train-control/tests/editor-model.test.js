const test = require('node:test');
const assert = require('node:assert/strict');

const storage = {};
global.window = {};
global.localStorage = {
  setItem(key, value) { storage[key] = value; },
  getItem(key) { return storage[key] || null; },
  removeItem(key) { delete storage[key]; }
};

require('../editor-model.js');
const model = global.window.EditorModel;

test('creates valid track and numbered infrastructure components', () => {
  model.clear();
  const track = model.makeComponent('trackSection', 'MainLine', 'straight', 200, 200);
  const point = model.makeComponent('point', 'SinglePoint', 'straight', 400, 200);
  const signal = model.makeComponent('signal', 'Hauptsignal', 'straight', 600, 200);
  const crossing = model.makeComponent('levelCrossing', 'RailwayLevelCrossing', 'straight', 800, 200);
  assert.equal(track.id, 'T-001');
  assert.equal(track.geometry.points.length, 2);
  assert.equal(point.elementNumber, 103);
  assert.equal(signal.elementNumber, 104);
  assert.equal(crossing.elementNumber, 105);
  assert.deepEqual(model.validate(model.state.components), []);
});

test('moves a component and shifts track geometry', () => {
  model.clear();
  const track = model.makeComponent('trackSection', 'MainLine', 'straight', 200, 200);
  model.moveComponent(track.id, 250, 260);
  assert.deepEqual(track.position, { x: 250, y: 260 });
  assert.deepEqual(track.geometry.points, [[190, 260], [310, 260]]);
});

test('detects duplicate IDs and invalid element numbers', () => {
  model.clear();
  const track = model.makeComponent('trackSection', 'MainLine', 'straight', 200, 200);
  model.state.components.push(JSON.parse(JSON.stringify(track)));
  const errors = model.validate(model.state.components);
  assert.ok(errors.some(error => error.includes('Duplicate or missing ID')));
});

test('saves and loads a valid scenario', () => {
  model.clear();
  model.makeComponent('trackSection', 'MainLine', 'straight', 200, 200);
  model.makeComponent('signal', 'Hauptsignal', 'straight', 600, 200);
  const result = model.save();
  assert.equal(result.ok, true);
  model.clear();
  model.load(global.localStorage.getItem('stellwerk-editor-scenario'));
  assert.equal(model.state.components.length, 2);
  assert.deepEqual(model.validate(model.state.components), []);
});

test('removes a component and clears its selection', () => {
  model.clear();
  const track = model.makeComponent('trackSection', 'MainLine', 'straight', 200, 200);
  model.select(track.id);
  model.removeComponent(track.id);
  assert.equal(model.state.components.length, 0);
  assert.equal(model.state.selectedId, null);
});
