(function () {
  'use strict';
  const catalog = window.STELLWERK_CATALOG || [];
  const state = { components: [], selectedId: null };

  function getCatalogEntry(id) {
    return catalog.find(entry => entry.id === id) || null;
  }

  function nextId(prefix) {
    let maximum = 0;
    state.components.forEach(component => {
      const match = String(component.id).match(/(\d+)$/);
      if (component.id.startsWith(prefix + '-') && match) maximum = Math.max(maximum, Number(match[1]));
    });
    return prefix + '-' + String(maximum + 1).padStart(3, '0');
  }

  function makeComponent(catalogId, x, y) {
    const entry = getCatalogEntry(catalogId);
    if (!entry) throw new Error('Unknown StellwerkSim component: ' + catalogId);
    const component = {
      id: nextId('EL'),
      catalogId: entry.id,
      type: entry.name,
      name: entry.name,
      position: { x: x, y: y },
      geometry: { type: 'point', x: x, y: y },
      attributes: JSON.parse(JSON.stringify(entry.attributes || {})),
      state: {}
    };
    state.components.push(component);
    return component;
  }

  function makeTrack(points) {
    if (!Array.isArray(points) || points.length !== 2) throw new Error('A track needs two points.');
    const start = points[0];
    const end = points[1];
    const length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    if (length <= 0) throw new Error('Track points must be different.');
    const component = {
      id: nextId('G'),
      catalogId: 'gleis',
      type: 'Gleis',
      name: 'Gleis',
      position: { x: (start[0] + end[0]) / 2, y: (start[1] + end[1]) / 2 },
      geometry: { type: 'polyline', points: [[start[0], start[1]], [end[0], end[1]]] },
      length: length,
      attributes: {},
      state: {}
    };
    state.components.push(component);
    return component;
  }

  function getComponent(id) {
    return state.components.find(component => component.id === id) || null;
  }

  function select(id) {
    state.selectedId = id;
  }

  function removeComponent(id) {
    state.components = state.components.filter(component => component.id !== id);
    if (state.selectedId === id) state.selectedId = null;
  }

  function moveComponent(id, x, y) {
    const component = getComponent(id);
    if (!component) return null;
    const dx = x - component.position.x;
    const dy = y - component.position.y;
    component.position = { x: x, y: y };
    if (component.catalogId === 'gleis') {
      component.geometry.points = component.geometry.points.map(point => [point[0] + dx, point[1] + dy]);
      const start = component.geometry.points[0];
      const end = component.geometry.points[1];
      component.length = Math.hypot(end[0] - start[0], end[1] - start[1]);
    } else {
      component.geometry = { type: 'point', x: x, y: y };
    }
    return component;
  }

  function validate(components) {
    const errors = [];
    const ids = new Set();
    components.forEach((component, index) => {
      if (!component.id || ids.has(component.id)) errors.push('Duplicate or missing ID at component ' + (index + 1));
      else ids.add(component.id);
      if (component.catalogId === 'gleis') {
        if (!component.position || !Number.isFinite(component.position.x) || !Number.isFinite(component.position.y)) errors.push('Invalid track position for ' + component.id);
        const points = component.geometry && component.geometry.points;
        const validPoints = Array.isArray(points) && points.length === 2 && points.every(point => Array.isArray(point) && point.length === 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]));
        if (!validPoints) errors.push('Invalid track geometry for ' + component.id);
        if (!Number.isFinite(component.length) || component.length <= 0) errors.push('Invalid track length for ' + component.id);
        return;
      }
      const entry = getCatalogEntry(component.catalogId);
      if (!entry) {
        errors.push('Unknown catalog component for ' + component.id);
        return;
      }
      if (component.type !== entry.name) errors.push('Type does not match catalog for ' + component.id);
      if (!component.position || !Number.isFinite(component.position.x) || !Number.isFinite(component.position.y)) errors.push('Invalid position for ' + component.id);
      if (!component.geometry || component.geometry.type !== 'point' || !Number.isFinite(component.geometry.x) || !Number.isFinite(component.geometry.y)) errors.push('Invalid geometry for ' + component.id);
      if (JSON.stringify(component.attributes || {}) !== JSON.stringify(entry.attributes || {})) errors.push('Attributes do not match official catalog for ' + component.id);
    });
    return errors;
  }

  function serialize() {
    return {
      format: 'stellwerk-editor-scenario',
      version: 2,
      canvas: { width: 1200, height: 700, units: 'logical pixels' },
      components: JSON.parse(JSON.stringify(state.components))
    };
  }

  function save() {
    const errors = validate(state.components);
    if (errors.length) return { ok: false, errors: errors };
    localStorage.setItem('stellwerk-editor-scenario', JSON.stringify(serialize()));
    return { ok: true, errors: [] };
  }

  function load(text) {
    const data = JSON.parse(text);
    if (data.format !== 'stellwerk-editor-scenario' || data.version !== 2 || !Array.isArray(data.components)) throw new Error('Invalid scenario format.');
    const errors = validate(data.components);
    if (errors.length) throw new Error(errors.join(' '));
    state.components = data.components;
    state.selectedId = null;
    return data;
  }

  function clear() {
    state.components = [];
    state.selectedId = null;
  }

  window.EditorModel = {
    CATALOG: catalog,
    state: state,
    getCatalogEntry: getCatalogEntry,
    makeComponent: makeComponent,
    makeTrack: makeTrack,
    getComponent: getComponent,
    select: select,
    removeComponent: removeComponent,
    moveComponent: moveComponent,
    validate: validate,
    serialize: serialize,
    save: save,
    load: load,
    clear: clear
  };
})();
