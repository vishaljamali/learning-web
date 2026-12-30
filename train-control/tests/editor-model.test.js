const test = require('node:test');
const assert = require('node:assert/strict');

const storage = {};
global.window = {};
global.localStorage = {
  setItem(key, value) { storage[key] = value; },
  getItem(key) { return storage[key] || null; },
  removeItem(key) { delete storage[key]; }
};

require('../editor-catalog.js');
require('../editor-model.js');
const model = global.window.EditorModel;

test('uses the official catalog without invented element numbers or states', () => {
  model.clear();
  assert.equal(model.CATALOG.length, 29);
  const point = model.makeComponent('weiche', 200, 200);
  const signal = model.makeComponent('signal', 400, 200);
  assert.equal(point.type, 'Weiche');
  assert.equal(signal.type, 'Signal');
  assert.equal(point.id, 'EL-001');
  assert.equal(signal.id, 'EL-002');
  assert.equal(point.elementNumber, undefined);
  assert.deepEqual(point.state, {});
  assert.deepEqual(model.validate(model.state.components), []);
});

test('creates a track from two user-defined points', () => {
  model.clear();
  const track = model.makeTrack([[100, 100], [220, 100]]);
  assert.equal(track.id, 'G-001');
  assert.equal(track.length, 120);
  assert.deepEqual(track.geometry.points, [[100, 100], [220, 100]]);
  model.moveComponent(track.id, 150, 160);
  assert.deepEqual(track.position, { x: 150, y: 160 });
  assert.deepEqual(track.geometry.points, [[90, 160], [210, 160]]);
  assert.equal(track.length, 120);
  assert.deepEqual(model.validate(model.state.components), []);
});

test('detects duplicate IDs and unknown catalog components', () => {
  model.clear();
  const component = model.makeComponent('signal', 200, 200);
  model.state.components.push(JSON.parse(JSON.stringify(component)));
  const errors = model.validate(model.state.components);
  assert.ok(errors.some(error => error.includes('Duplicate or missing ID')));
  assert.throws(() => model.makeComponent('not-a-component', 100, 100));
});

test('saves and loads a version 2 catalog scenario', () => {
  model.clear();
  model.makeComponent('signal', 200, 200);
  model.makeTrack([[100, 100], [220, 100]]);
  const result = model.save();
  assert.equal(result.ok, true);
  model.clear();
  model.load(global.localStorage.getItem('stellwerk-editor-scenario'));
  assert.equal(model.state.components.length, 2);
  assert.deepEqual(model.validate(model.state.components), []);
});

test('removes a component and clears its selection', () => {
  model.clear();
  const component = model.makeComponent('signal', 200, 200);
  model.select(component.id);
  model.removeComponent(component.id);
  assert.equal(model.state.components.length, 0);
  assert.equal(model.state.selectedId, null);
});

test('rejects non-finite track geometry', () => {
  model.clear();
  const track = model.makeTrack([[0, 0], [100, 0]]);
  track.geometry.points[0][0] = NaN;
  track.length = NaN;
  const errors = model.validate(model.state.components);
  assert.ok(errors.length > 0);
});

test('creates, validates and saves connections', () => {
  model.clear();
  const track = model.makeTrack([[100, 100], [220, 100]]);
  const signal = model.makeComponent('signal', 400, 100);
  const connection = model.addConnection(track.id, signal.id);
  assert.equal(connection.id, 'C-001');
  assert.deepEqual(model.validate(model.state.components, model.state.connections), []);
  assert.throws(() => model.addConnection(track.id, signal.id));
  assert.equal(model.save().ok, true);
  model.clear();
  model.load(global.localStorage.getItem('stellwerk-editor-scenario'));
  assert.equal(model.state.connections.length, 1);
  assert.deepEqual(model.validate(model.state.components, model.state.connections), []);
  model.removeConnection(connection.id);
  assert.equal(model.state.connections.length, 0);
});
