(function () {
  'use strict';

  const PREFIXES = { trackSection: 'T', point: 'P', signal: 'S', levelCrossing: 'X', platform: 'PL', buffer: 'B' };
  const TRACK_TYPES = ['MainLine', 'PlatformLoop', 'Siding', 'Crossover', 'BlockSection'];
  const SIGNAL_TYPES = ['Hauptsignal', 'Vorsignal', 'Schutzsignal', 'Zugdeckungssignal'];
  const POINT_TYPES = ['SinglePoint', 'CrossoverPoint', 'GroupPoint'];
  const state = { components: [], selectedId: null };
  let elementCounter = 103;

  function nextId(type) {
    const prefix = PREFIXES[type];
    let maximum = 0;
    state.components.forEach(component => {
      if (component.type !== type) return;
      const match = String(component.id).match(/(\d+)$/);
      if (match) maximum = Math.max(maximum, Number(match[1]));
    });
    return prefix + '-' + String(maximum + 1).padStart(3, '0');
  }

  function nextElementNumber() {
    while (state.components.some(component => component.elementNumber === elementCounter)) elementCounter += 1;
    if (elementCounter > 198) throw new Error('No element numbers remain in the 103 to 198 range.');
    const value = elementCounter;
    elementCounter += 1;
    return value;
  }

  function makeComponent(type, subtype, shape, x, y) {
    const component = {
      id: nextId(type),
      type: type,
      subtype: subtype,
      name: nextId(type),
      position: { x: x, y: y },
      geometry: { type: 'point', x: x, y: y },
      state: {}
    };
    component.name = component.id;
    if (type === 'trackSection') {
      component.subtype = subtype || 'MainLine';
      component.shape = shape || 'straight';
      component.geometry = shape === 'curve'
        ? { type: 'polyline', points: [[x - 50, y + 40], [x, y - 40], [x + 50, y + 40]] }
        : { type: 'polyline', points: [[x - 60, y], [x + 60, y]] };
      component.length = shape === 'curve' ? 140 : 120;
      component.state = { occupied: false, lockedBy: null, edges: [] };
    } else if (type === 'point') {
      component.elementNumber = nextElementNumber();
      component.state = { position: 'N', common: null, normal: null, reverse: null, lockedBy: null, detected: true };
    } else if (type === 'signal') {
      component.elementNumber = nextElementNumber();
      component.stellwerkSimType = subtype || 'Hauptsignal';
      component.state = { aspect: 'RED', routeId: null, approachLock: 0, operatingMode: 'NORMAL' };
    } else if (type === 'levelCrossing') {
      component.elementNumber = nextElementNumber();
      component.state = { closed: false };
    } else if (type === 'platform') {
      component.state = { trackSectionId: null, stopPosition: null };
    } else if (type === 'buffer') {
      component.state = { endpointType: subtype || 'BufferStop' };
    }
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
    if (component.type === 'trackSection') {
      component.geometry.points = component.geometry.points.map(point => [point[0] + dx, point[1] + dy]);
    } else {
      component.geometry = { type: 'point', x: x, y: y };
    }
    return component;
  }

  function validate(components) {
    const errors = [];
    const ids = new Set();
    const elementNumbers = new Set();
    const validTypes = new Set(Object.keys(PREFIXES));
    components.forEach((component, index) => {
      if (!component.id || ids.has(component.id)) errors.push('Duplicate or missing ID at component ' + (index + 1));
      else ids.add(component.id);
      if (!validTypes.has(component.type)) errors.push('Invalid type for ' + component.id);
      if (!component.geometry) errors.push('Missing geometry for ' + component.id);
      if (component.type === 'trackSection') {
        if (!TRACK_TYPES.includes(component.subtype)) errors.push('Invalid track type for ' + component.id);
        if (!component.geometry || !Array.isArray(component.geometry.points) || component.geometry.points.length < 2) errors.push('Invalid track geometry for ' + component.id);
        if (typeof component.length !== 'number' || component.length <= 0) errors.push('Invalid track length for ' + component.id);
      } else if (component.geometry && (typeof component.geometry.x !== 'number' || typeof component.geometry.y !== 'number')) {
        errors.push('Invalid point geometry for ' + component.id);
      }
      if (component.type === 'point') {
        if (!POINT_TYPES.includes(component.subtype)) errors.push('Invalid point type for ' + component.id);
        if (!component.state || !['N', 'R'].includes(component.state.position)) errors.push('Invalid point position for ' + component.id);
      }
      if (component.type === 'signal') {
        if (!SIGNAL_TYPES.includes(component.stellwerkSimType)) errors.push('Invalid signal type for ' + component.id);
        if (!component.state || !['RED', 'YELLOW', 'GREEN', 'DARK', 'WHITE'].includes(component.state.aspect)) errors.push('Invalid signal aspect for ' + component.id);
      }
      if (['signal', 'point', 'levelCrossing'].includes(component.type)) {
        const number = component.elementNumber;
        if (!Number.isInteger(number) || number < 103 || number > 198) errors.push('Invalid element number for ' + component.id);
        else if (elementNumbers.has(number)) errors.push('Duplicate element number ' + number);
        else elementNumbers.add(number);
      }
      if (component.type === 'levelCrossing' && (!component.state || typeof component.state.closed !== 'boolean')) errors.push('Invalid level crossing state for ' + component.id);
      if (component.type === 'platform' && (!component.state || !('trackSectionId' in component.state))) errors.push('Invalid platform state for ' + component.id);
      if (component.type === 'buffer' && (!component.state || !component.state.endpointType)) errors.push('Invalid buffer state for ' + component.id);
      if (component.state && Array.isArray(component.state.edges)) {
        component.state.edges.forEach(edge => {
          if (!components.some(other => other.id === edge)) errors.push('Unknown edge ' + edge + ' for ' + component.id);
        });
      }
    });
    return errors;
  }

  function serialize() {
    return {
      format: 'stellwerk-editor-scenario',
      version: 1,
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

  function syncCounters() {
    let maximum = 102;
    state.components.forEach(component => {
      if (Number.isInteger(component.elementNumber)) maximum = Math.max(maximum, component.elementNumber);
    });
    elementCounter = maximum + 1;
  }

  function load(text) {
    const data = JSON.parse(text);
    if (data.format !== 'stellwerk-editor-scenario' || !Array.isArray(data.components)) throw new Error('Invalid scenario format.');
    const errors = validate(data.components);
    if (errors.length) throw new Error(errors.join(' '));
    state.components = data.components;
    state.selectedId = null;
    syncCounters();
    return data;
  }

  function clear() {
    state.components = [];
    state.selectedId = null;
    elementCounter = 103;
  }

  window.EditorModel = {
    PREFIXES: PREFIXES,
    TRACK_TYPES: TRACK_TYPES,
    SIGNAL_TYPES: SIGNAL_TYPES,
    POINT_TYPES: POINT_TYPES,
    state: state,
    makeComponent: makeComponent,
    getComponent: getComponent,
    select: select,
    removeComponent: removeComponent,
    moveComponent: moveComponent,
    validate: validate,
    serialize: serialize,
    save: save,
    load: load,
    clear: clear,
    syncCounters: syncCounters
  };
})();
