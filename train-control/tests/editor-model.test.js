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
  assert.equal(point.elementNumber, null);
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

test('creates a curved three-point track', () => {
  model.clear();
  const track = model.makeTrack([[100, 100], [200, 40], [300, 100]]);
  assert.equal(track.shape, 'curve');
  assert.equal(track.geometry.points.length, 3);
  assert.ok(track.length > 0);
  assert.deepEqual(model.validate(model.state.components, model.state.connections, model.state.routes), []);
});

test('rejects duplicate connection pairs during validation', () => {
  model.clear();
  const a = model.makeComponent('signal', 100, 100);
  const b = model.makeComponent('weiche', 300, 100);
  model.addConnection(a.id, b.id);
  model.state.connections.push({ id: 'C-002', from: a.id, to: b.id, fromEndpoint: null, toEndpoint: null });
  const errors = model.validate(model.state.components, model.state.connections, model.state.routes);
  assert.ok(errors.some(error => error.includes('Duplicate connection pair')));
});

test('renumbers ENR uniquely and validates routes and preview points', () => {
  model.clear();
  const track = model.makeTrack([[100, 300], [500, 300]]);
  const left = model.makeComponent('signal', 80, 300);
  const right = model.makeComponent('signal', 520, 300);
  model.addConnection(left.id, track.id);
  model.addConnection(track.id, right.id);
  assert.equal(model.renumberEnr(), 2);
  assert.deepEqual(model.state.components.filter(c => c.catalogId !== 'gleis').map(c => c.elementNumber).sort(), [103, 104]);
  assert.equal(model.generateRoutes(), 2);
  assert.deepEqual(model.validate(model.state.components, model.state.connections, model.state.routes), []);
  const points = model.routePoints(model.state.routes[0]);
  assert.ok(points.length >= 2);
});

test('rejects off-canvas coordinates and reports warnings', () => {
  model.clear();
  const signal = model.makeComponent('signal', 100, 100);
  model.moveComponent(signal.id, -500, 100);
  assert.ok(model.validate(model.state.components).some(error => error.includes('outside canvas')));
  model.moveComponent(signal.id, 100, 100);
  const warnings = model.warnings(model.state.components, model.state.connections);
  assert.ok(warnings.some(text => text.includes('Disconnected')));
  assert.ok(warnings.some(text => text.includes('Missing ENR')));
});

test('removes routes when a connection breaks their path', () => {
  model.clear();
  const track = model.makeTrack([[100, 300], [500, 300]]);
  const left = model.makeComponent('signal', 80, 300);
  const right = model.makeComponent('signal', 520, 300);
  left.trackId = null;
  right.trackId = null;
  const first = model.addConnection(left.id, track.id);
  model.addConnection(track.id, right.id);
  assert.equal(model.generateRoutes(), 2);
  model.removeConnection(first.id);
  assert.equal(model.state.routes.length, 0);
  assert.deepEqual(model.validate(model.state.components, model.state.connections, model.state.routes), []);
});

test('places modular tracks and auto-connects aligned endpoints', () => {
  model.clear();
  const first = model.makeTrackModule('h', 300, 300);
  const next = model.nextTrackPlacement('h');
  assert.deepEqual(next, { x: 420, y: 300 });
  const second = model.makeTrackModule('h', next.x, next.y);
  const curve = model.makeTrackModule('ne', 600, 300);
  assert.equal(model.state.connections.length, 1);
  assert.equal(curve.shape, 'curve');
  assert.ok(curve.length > 0);
  assert.deepEqual(model.validate(model.state.components, model.state.connections, model.state.routes), []);
});

test('attaches signals to tracks and moves them with the track', () => {
  model.clear();
  const track = model.makeTrackModule('h', 300, 300);
  const signal = model.makeComponent('signal', 350, 300);
  assert.equal(signal.trackId, track.id);
  const originalX = signal.position.x;
  model.moveComponent(track.id, 360, 320);
  assert.ok(Math.abs(signal.position.x - (originalX + 60)) < 0.001);
  assert.ok(Math.abs(signal.position.y - 320) < 0.001);
  const warnings = model.warnings(model.state.components, model.state.connections);
  assert.ok(!warnings.some(text => text.includes('Disconnected component: ' + signal.id)));
});

test('finds routes through attached signals', () => {
  model.clear();
  const track = model.makeTrackModule('h', 300, 300);
  const left = model.makeComponent('signal', 230, 300);
  const right = model.makeComponent('signal', 370, 300);
  assert.equal(left.trackId, track.id);
  assert.equal(right.trackId, track.id);
  assert.equal(model.generateRoutes(), 2);
  assert.deepEqual(model.validate(model.state.components, model.state.connections, model.state.routes), []);
});
