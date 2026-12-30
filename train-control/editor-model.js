(function () {
  'use strict';
  const catalog = window.STELLWERK_CATALOG || [];
  const BOUNDS = { width: 1200, height: 700 };
  const SIGNAL_IDS = ['signal', 'schutzsignal', 'vorsignal', 'zugdeckungssignal'];
  const TRACK_MODULES = {
    h: { label: 'Gleis ↔', points: [[-60, 0], [60, 0]] },
    v: { label: 'Gleis ↕', points: [[0, -60], [0, 60]] },
    ne: { label: 'Kurve ↰', points: [[-60, 0], [0, 0], [0, -60]] },
    nw: { label: 'Kurve ↱', points: [[60, 0], [0, 0], [0, -60]] },
    se: { label: 'Kurve ↲', points: [[-60, 0], [0, 0], [0, 60]] },
    sw: { label: 'Kurve ↳', points: [[60, 0], [0, 0], [0, 60]] }
  };
  const state = {
    components: [],
    connections: [],
    routes: [],
    selectedId: null,
    selectedIds: [],
    selectedConnectionId: null,
    selectedRouteId: null,
    projectName: 'Untitled layout',
    scale: '1:1',
    changeCount: 0,
    dirty: false
  };

  function getCatalogEntry(id) {
    return catalog.find(entry => entry.id === id) || null;
  }

  function nextId(prefix, items) {
    let maximum = 0;
    items.forEach(item => {
      if (!item.id || !item.id.startsWith(prefix + '-')) return;
      const number = Number(item.id.slice(prefix.length + 1));
      if (Number.isFinite(number)) maximum = Math.max(maximum, number);
    });
    return prefix + '-' + String(maximum + 1).padStart(3, '0');
  }

  function markChanged() {
    state.changeCount += 1;
    state.dirty = true;
  }

  function getComponent(id) {
    return state.components.find(component => component.id === id) || null;
  }

  function makeComponent(catalogId, x, y) {
    const entry = getCatalogEntry(catalogId);
    if (!entry) throw new Error('Unknown StellwerkSim component: ' + catalogId);
    const component = {
      id: nextId('EL', state.components),
      catalogId: entry.id,
      type: entry.name,
      name: entry.name,
      position: { x: x, y: y },
      geometry: { type: 'point', x: x, y: y },
      attributes: JSON.parse(JSON.stringify(entry.attributes || {})),
      elementNumber: null,
      swWert: null,
      richtung: null,
      scale: null,
      color: null,
      state: {}
    };
    state.components.push(component);
    if (isSignalComponent(component)) attachNearestTrack(component.id);
    markChanged();
    return component;
  }

  function isSignalComponent(component) {
    return Boolean(component && SIGNAL_IDS.includes(component.catalogId));
  }

  function curveLength(points) {
    let length = 0;
    let previous = points[0];
    for (let step = 1; step <= 24; step += 1) {
      const t = step / 24;
      const inv = 1 - t;
      const x = inv * inv * points[0][0] + 2 * inv * t * points[1][0] + t * t * points[2][0];
      const y = inv * inv * points[0][1] + 2 * inv * t * points[1][1] + t * t * points[2][1];
      length += Math.hypot(x - previous[0], y - previous[1]);
      previous = [x, y];
    }
    return length;
  }

  function trackLength(points) {
    let length = 0;
    for (let index = 1; index < points.length; index += 1) {
      length += Math.hypot(points[index][0] - points[index - 1][0], points[index][1] - points[index - 1][1]);
    }
    return length;
  }

  function makeTrack(points) {
    if (!Array.isArray(points) || (points.length !== 2 && points.length !== 3)) throw new Error('A track needs two or three points.');
    const valid = points.every(point => Array.isArray(point) && point.length === 2 && Number.isFinite(point[0]) && Number.isFinite(point[1]));
    if (!valid) throw new Error('Track points must be finite numbers.');
    const length = points.length === 3 ? curveLength(points) : trackLength(points);
    if (length <= 0) throw new Error('Track points must be different.');
    const sumX = points.reduce((sum, point) => sum + point[0], 0);
    const sumY = points.reduce((sum, point) => sum + point[1], 0);
    const component = {
      id: nextId('G', state.components),
      catalogId: 'gleis',
      type: 'Gleis',
      name: 'Gleis',
      position: { x: sumX / points.length, y: sumY / points.length },
      geometry: { type: 'polyline', points: points.map(point => [point[0], point[1]]) },
      shape: points.length === 3 ? 'curve' : 'straight',
      length: length,
      attributes: {},
      elementNumber: null,
      swWert: null,
      richtung: null,
      scale: state.scale,
      color: null,
      state: {}
    };
    state.components.push(component);
    autoConnectTracks();
    markChanged();
    return component;
  }

  function endpoints(component) {
    if (component.catalogId === 'gleis') {
      const points = component.geometry.points;
      return [
        { endpoint: 'A', x: points[0][0], y: points[0][1] },
        { endpoint: 'B', x: points[points.length - 1][0], y: points[points.length - 1][1] }
      ];
    }
    return [{ endpoint: null, x: component.position.x, y: component.position.y }];
  }

  function endpointPoint(component, endpoint) {
    const list = endpoints(component);
    const found = list.find(item => item.endpoint === endpoint);
    return found || list[0];
  }

  function nearestEndpoint(component, target) {
    const list = endpoints(component);
    let best = list[0];
    let bestDistance = Infinity;
    list.forEach(point => {
      const distance = Math.hypot(point.x - target.x, point.y - target.y);
      if (distance < bestDistance) { bestDistance = distance; best = point; }
    });
    return best;
  }

  function nearestPointOnTrack(track, target) {
    const points = track.geometry.points;
    if (points.length === 3) {
      let best = { x: points[0][0], y: points[0][1], distance: Infinity };
      for (let step = 0; step <= 32; step += 1) {
        const t = step / 32;
        const one = 1 - t;
        const x = one * one * points[0][0] + 2 * one * t * points[1][0] + t * t * points[2][0];
        const y = one * one * points[0][1] + 2 * one * t * points[1][1] + t * t * points[2][1];
        const distance = Math.hypot(x - target.x, y - target.y);
        if (distance < best.distance) best = { x: x, y: y, distance: distance };
      }
      return best;
    }
    const start = points[0];
    const end = points[1];
    const dx = end[0] - start[0];
    const dy = end[1] - start[1];
    const lengthSquared = dx * dx + dy * dy;
    const t = lengthSquared ? Math.max(0, Math.min(1, ((target.x - start[0]) * dx + (target.y - start[1]) * dy) / lengthSquared)) : 0;
    const x = start[0] + dx * t;
    const y = start[1] + dy * t;
    return { x: x, y: y, distance: Math.hypot(x - target.x, y - target.y) };
  }

  function attachSignalToTrack(signalId, trackId) {
    const signal = getComponent(signalId);
    const track = getComponent(trackId);
    if (!signal || !track || track.catalogId !== 'gleis') return null;
    const point = nearestPointOnTrack(track, signal.position);
    signal.trackId = track.id;
    signal.position = { x: point.x, y: point.y };
    signal.geometry = { type: 'point', x: point.x, y: point.y };
    return track;
  }

  function attachNearestTrack(signalId) {
    const signal = getComponent(signalId);
    if (!signal || !isSignalComponent(signal)) return null;
    let best = null;
    let bestDistance = Infinity;
    state.components.filter(component => component.catalogId === 'gleis').forEach(track => {
      const point = nearestPointOnTrack(track, signal.position);
      if (point.distance < bestDistance) { bestDistance = point.distance; best = { track: track, point: point }; }
    });
    if (!best || bestDistance > 140) { signal.trackId = null; return null; }
    signal.trackId = best.track.id;
    signal.position = { x: best.point.x, y: best.point.y };
    signal.geometry = { type: 'point', x: best.point.x, y: best.point.y };
    return best.track;
  }

  function trackModuleGeometry(kind, x, y) {
    const definition = TRACK_MODULES[kind];
    if (!definition) throw new Error('Unknown track module: ' + kind);
    return {
      points: definition.points.map(point => [point[0] + x, point[1] + y]),
      shape: definition.points.length === 3 ? 'curve' : 'straight'
    };
  }

  function makeTrackModule(kind, x, y) {
    const geometry = trackModuleGeometry(kind, x, y);
    const length = geometry.points.length === 3 ? curveLength(geometry.points) : trackLength(geometry.points);
    const component = {
      id: nextId('G', state.components),
      catalogId: 'gleis',
      type: 'Gleis',
      name: 'Gleis',
      position: { x: x, y: y },
      geometry: { type: 'polyline', points: geometry.points },
      shape: geometry.shape,
      moduleType: kind,
      length: length,
      attributes: {},
      elementNumber: null,
      swWert: null,
      richtung: null,
      scale: state.scale,
      color: null,
      state: {}
    };
    state.components.push(component);
    autoConnectTracks();
    markChanged();
    return component;
  }

  function nextTrackPlacement(kind) {
    const definition = TRACK_MODULES[kind];
    if (!definition) throw new Error('Unknown track module: ' + kind);
    const used = new Set();
    state.connections.forEach(connection => {
      if (connection.fromEndpoint) used.add(connection.from + ':' + connection.fromEndpoint);
      if (connection.toEndpoint) used.add(connection.to + ':' + connection.toEndpoint);
    });
    const tracks = state.components.filter(component => component.catalogId === 'gleis');
    const ordered = tracks.slice().sort((a, b) => (state.selectedIds.includes(b.id) ? 1 : 0) - (state.selectedIds.includes(a.id) ? 1 : 0));
    for (const track of ordered) {
      const open = endpoints(track).slice().reverse().find(endpoint => !used.has(track.id + ':' + endpoint.endpoint));
      if (open) {
        const relative = definition.points[0];
        return { x: Math.round((open.x - relative[0]) / 20) * 20, y: Math.round((open.y - relative[1]) / 20) * 20 };
      }
    }
    return { x: 300, y: 300 };
  }

  function autoConnectTracks() {
    const tracks = state.components.filter(component => component.catalogId === 'gleis');
    let added = 0;
    for (let firstIndex = 0; firstIndex < tracks.length; firstIndex += 1) {
      for (let secondIndex = firstIndex + 1; secondIndex < tracks.length; secondIndex += 1) {
        const first = tracks[firstIndex];
        const second = tracks[secondIndex];
        if (duplicateConnection(first.id, second.id, state.connections)) continue;
        let linked = false;
        endpoints(first).forEach(firstEnd => {
          if (linked) return;
          endpoints(second).forEach(secondEnd => {
            if (linked) return;
            if (Math.hypot(firstEnd.x - secondEnd.x, firstEnd.y - secondEnd.y) <= 2) {
              try { addConnection(first.id, second.id, firstEnd.endpoint, secondEnd.endpoint); added += 1; linked = true; } catch (error) { /* already linked */ }
            }
          });
        });
      }
    }
    return added;
  }

  function moveComponent(id, x, y) {
    const component = getComponent(id);
    if (!component) return null;
    const dx = x - component.position.x;
    const dy = y - component.position.y;
    component.position = { x: x, y: y };
    if (component.catalogId === 'gleis') {
      component.geometry.points = component.geometry.points.map(point => [point[0] + dx, point[1] + dy]);
      component.length = component.geometry.points.length === 3 ? curveLength(component.geometry.points) : trackLength(component.geometry.points);
      state.components.filter(item => item.trackId === component.id).forEach(signal => {
        signal.position = { x: signal.position.x + dx, y: signal.position.y + dy };
        signal.geometry = { type: 'point', x: signal.position.x, y: signal.position.y };
      });
    } else {
      component.geometry = { type: 'point', x: x, y: y };
      if (isSignalComponent(component)) attachNearestTrack(id);
    }
    return component;
  }

  function select(id, additive) {
    if (!getComponent(id)) return;
    if (additive) {
      if (state.selectedIds.includes(id)) state.selectedIds = state.selectedIds.filter(item => item !== id);
      else state.selectedIds.push(id);
      state.selectedId = state.selectedIds[state.selectedIds.length - 1] || null;
    } else {
      state.selectedIds = [id];
      state.selectedId = id;
    }
    state.selectedConnectionId = null;
    state.selectedRouteId = null;
  }

  function clearSelection() {
    state.selectedId = null;
    state.selectedIds = [];
    state.selectedConnectionId = null;
    state.selectedRouteId = null;
  }

  function removeComponent(id) {
    state.components = state.components.filter(component => component.id !== id);
    state.connections = state.connections.filter(connection => connection.from !== id && connection.to !== id);
    state.routes = state.routes.filter(route => !route.sections.includes(id));
    state.selectedIds = state.selectedIds.filter(item => item !== id);
    if (state.selectedId === id) state.selectedId = state.selectedIds[state.selectedIds.length - 1] || null;
    markChanged();
  }

  function deleteSelected() {
    state.selectedIds.slice().forEach(id => removeComponent(id));
    clearSelection();
  }

  function duplicateConnection(fromId, toId, links) {
    return links.some(connection => (connection.from === fromId && connection.to === toId) || (connection.from === toId && connection.to === fromId));
  }

  function addConnection(fromId, toId, fromEndpoint, toEndpoint) {
    if (fromId === toId) throw new Error('A component cannot connect to itself.');
    const from = getComponent(fromId);
    const to = getComponent(toId);
    if (!from || !to) throw new Error('Both components must exist.');
    if (duplicateConnection(fromId, toId, state.connections)) throw new Error('These components are already connected.');
    const fromPoint = fromEndpoint ? endpointPoint(from, fromEndpoint) : nearestEndpoint(from, to.position);
    const toPoint = toEndpoint ? endpointPoint(to, toEndpoint) : nearestEndpoint(to, from.position);
    const connection = {
      id: nextId('C', state.connections),
      from: fromId,
      to: toId,
      fromEndpoint: fromPoint.endpoint,
      toEndpoint: toPoint.endpoint
    };
    state.connections.push(connection);
    markChanged();
    return connection;
  }

  function removeConnection(id) {
    state.connections = state.connections.filter(connection => connection.id !== id);
    state.routes = state.routes.filter(route => {
      const path = findPath(route.start, route.end, state.connections, state.components);
      return Boolean(path && path.length > 1);
    });
    if (state.selectedConnectionId === id) state.selectedConnectionId = null;
    markChanged();
  }

  function connectionEndpoints(connection, components) {
    const list = components || state.components;
    const from = list.find(component => component.id === connection.from);
    const to = list.find(component => component.id === connection.to);
    if (!from || !to) return null;
    const fromPoint = connection.fromEndpoint ? endpointPoint(from, connection.fromEndpoint) : nearestEndpoint(from, to.position);
    const toPoint = connection.toEndpoint ? endpointPoint(to, connection.toEndpoint) : nearestEndpoint(to, from.position);
    return [[fromPoint.x, fromPoint.y], [toPoint.x, toPoint.y]];
  }

  function setField(id, field, value) {
    const component = getComponent(id);
    if (!component) throw new Error('Component not found.');
    if (field === 'name') component.name = String(value || '').trim() || component.type;
    else if (field === 'elementNumber') {
      if (value === '' || value === null) component.elementNumber = null;
      else {
        const number = Number(value);
        if (!Number.isInteger(number) || number < 100) throw new Error('ENR must be an integer of 100 or more.');
        component.elementNumber = number;
      }
    } else if (field === 'swWert') component.swWert = value === '' ? null : String(value);
    else if (field === 'richtung') component.richtung = value === '' ? null : String(value);
    else if (field === 'color') component.color = value || null;
    else if (field === 'scale') component.scale = value || null;
    else throw new Error('Unknown component field.');
    markChanged();
    return component;
  }

  function renumberEnr() {
    let next = 103;
    const used = new Set();
    state.components.forEach(component => {
      if (component.catalogId === 'gleis') return;
      while (used.has(next)) next += 1;
      component.elementNumber = next;
      used.add(next);
      next += 1;
    });
    markChanged();
    return used.size;
  }

  function findPath(startId, endId, connections, components) {
    const links = connections || state.connections;
    const list = components || state.components;
    const adjacency = {};
    list.forEach(component => { adjacency[component.id] = []; });
    list.forEach(component => {
      if (component.trackId && adjacency[component.trackId] && adjacency[component.id]) {
        adjacency[component.id].push(component.trackId);
        adjacency[component.trackId].push(component.id);
      }
    });
    links.forEach(connection => {
      if (adjacency[connection.from] && adjacency[connection.to]) {
        adjacency[connection.from].push(connection.to);
        adjacency[connection.to].push(connection.from);
      }
    });
    const queue = [startId];
    const previous = {};
    previous[startId] = null;
    while (queue.length) {
      const current = queue.shift();
      if (current === endId) break;
      (adjacency[current] || []).forEach(next => {
        if (!(next in previous)) { previous[next] = current; queue.push(next); }
      });
    }
    if (!(endId in previous)) return null;
    const path = [];
    let cursor = endId;
    while (cursor !== null) { path.unshift(cursor); cursor = previous[cursor]; }
    return path;
  }

  function signalComponents() {
    return state.components.filter(component => SIGNAL_IDS.includes(component.catalogId));
  }

  function addRoute(startId, endId, mode) {
    const sections = findPath(startId, endId, state.connections, state.components);
    if (!sections || sections.length < 2) throw new Error('No connected route exists between these signals.');
    if (duplicateRoute(startId, endId)) throw new Error('This route already exists.');
    const route = { id: nextId('R', state.routes), start: startId, end: endId, mode: mode || 'auto', sections: sections, state: 'DEFINED' };
    state.routes.push(route);
    markChanged();
    return route;
  }

  function duplicateRoute(startId, endId) {
    return state.routes.some(route => route.start === startId && route.end === endId);
  }

  function generateRoutes() {
    state.routes = [];
    const signals = signalComponents();
    signals.forEach(start => signals.forEach(end => {
      if (start.id === end.id) return;
      const path = findPath(start.id, end.id, state.connections, state.components);
      if (path) state.routes.push({ id: nextId('R', state.routes), start: start.id, end: end.id, mode: 'auto', sections: path, state: 'DEFINED' });
    }));
    markChanged();
    return state.routes.length;
  }

  function removeRoute(id) {
    state.routes = state.routes.filter(route => route.id !== id);
    if (state.selectedRouteId === id) state.selectedRouteId = null;
    markChanged();
  }

  function setRouteMode(id, mode) {
    const route = state.routes.find(item => item.id === id);
    if (!route) throw new Error('Route not found.');
    route.mode = mode;
    markChanged();
  }

  function routePoints(route) {
    const points = [];
    for (let index = 1; index < route.sections.length; index += 1) {
      const connection = state.connections.find(link => (link.from === route.sections[index - 1] && link.to === route.sections[index]) || (link.from === route.sections[index] && link.to === route.sections[index - 1]));
      if (!connection) continue;
      const ends = connectionEndpoints(connection, state.components);
      if (ends) { points.push(ends[0], ends[1]); }
    }
    return points;
  }

  function validate(components, connections, routes) {
    const errors = [];
    const ids = new Set();
    const links = connections || state.connections;
    const routeList = routes || state.routes || [];
    const enrNumbers = new Set();
    components.forEach((component, index) => {
      if (!component.id || ids.has(component.id)) errors.push('Duplicate or missing ID at component ' + (index + 1));
      else ids.add(component.id);
      const inside = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= BOUNDS.width;
      const insideY = value => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= BOUNDS.height;
      if (component.catalogId === 'gleis') {
        if (!component.position || !inside(component.position.x) || !insideY(component.position.y)) errors.push('Track outside canvas: ' + component.id);
        const points = component.geometry && component.geometry.points;
        const validPoints = Array.isArray(points) && (points.length === 2 || points.length === 3) && points.every(point => Array.isArray(point) && point.length === 2 && inside(point[0]) && insideY(point[1]));
        if (!validPoints) errors.push('Invalid track geometry: ' + component.id);
        if (!Number.isFinite(component.length) || component.length <= 0) errors.push('Invalid track length: ' + component.id);
        return;
      }
      const entry = getCatalogEntry(component.catalogId);
      if (!entry) { errors.push('Unknown catalog component: ' + component.id); return; }
      if (component.type !== entry.name) errors.push('Type does not match catalog: ' + component.id);
      if (component.trackId) { const track = components.find(item => item.id === component.trackId); if (!track || track.catalogId !== 'gleis') errors.push('Unknown track attachment: ' + component.id); }
      if (!component.position || !inside(component.position.x) || !insideY(component.position.y)) errors.push('Component outside canvas: ' + component.id);
      if (!component.geometry || component.geometry.type !== 'point' || !inside(component.geometry.x) || !insideY(component.geometry.y)) errors.push('Invalid geometry: ' + component.id);
      if (JSON.stringify(component.attributes || {}) !== JSON.stringify(entry.attributes || {})) errors.push('Attributes do not match catalog: ' + component.id);
      if (component.elementNumber !== null && component.elementNumber !== undefined) {
        if (!Number.isInteger(component.elementNumber) || component.elementNumber < 100) errors.push('Invalid ENR: ' + component.id);
        else if (enrNumbers.has(component.elementNumber)) errors.push('Duplicate ENR ' + component.elementNumber);
        else enrNumbers.add(component.elementNumber);
      }
    });
    const componentIds = new Set(components.map(component => component.id));
    const connectionIds = new Set();
    links.forEach(connection => {
      if (!connection.id || connectionIds.has(connection.id)) errors.push('Duplicate or missing connection ID');
      else connectionIds.add(connection.id);
      if (!componentIds.has(connection.from) || !componentIds.has(connection.to)) errors.push('Unknown component in connection ' + connection.id);
      if (connection.from === connection.to) errors.push('Self connection in ' + connection.id);
      if (duplicateConnection(connection.from, connection.to, links.filter(item => item.id !== connection.id))) errors.push('Duplicate connection pair ' + connection.id);
      const from = components.find(component => component.id === connection.from);
      const to = components.find(component => component.id === connection.to);
      if (from && from.catalogId === 'gleis' && connection.fromEndpoint && !endpoints(from).some(item => item.endpoint === connection.fromEndpoint)) errors.push('Invalid start endpoint in ' + connection.id);
      if (to && to.catalogId === 'gleis' && connection.toEndpoint && !endpoints(to).some(item => item.endpoint === connection.toEndpoint)) errors.push('Invalid end endpoint in ' + connection.id);
    });
    routeList.forEach(route => {
      if (!componentIds.has(route.start) || !componentIds.has(route.end)) errors.push('Route has unknown signal: ' + route.id);
      if (!Array.isArray(route.sections) || route.sections.length < 2) errors.push('Route has no path: ' + route.id);
      else if (!findPath(route.start, route.end, links, components)) errors.push('Route path no longer exists: ' + route.id);
    });
    return errors;
  }

  function warnings(components, connections) {
    const result = [];
    const links = connections || state.connections;
    const linked = new Set();
    links.forEach(connection => { linked.add(connection.from); linked.add(connection.to); });
    components.forEach(component => {
      if (component.trackId) { linked.add(component.id); linked.add(component.trackId); }
    });
    components.forEach(component => {
      if (!linked.has(component.id)) result.push('Disconnected component: ' + component.id);
      if (component.catalogId !== 'gleis') {
        const entry = getCatalogEntry(component.catalogId);
        if (entry && entry.attributes && String(entry.attributes.enr || '').startsWith('ja') && component.elementNumber === null) result.push('Missing ENR: ' + component.id);
        if (entry && !entry.verified) result.push('Catalog attributes pending: ' + component.id);
      }
    });
    return result;
  }

  function serialize() {
    return {
      format: 'stellwerk-editor-scenario',
      version: 3,
      canvas: { width: BOUNDS.width, height: BOUNDS.height, units: 'logical pixels' },
      projectName: state.projectName,
      scale: state.scale,
      components: JSON.parse(JSON.stringify(state.components)),
      connections: JSON.parse(JSON.stringify(state.connections)),
      routes: JSON.parse(JSON.stringify(state.routes))
    };
  }

  function save() {
    const errors = validate(state.components, state.connections, state.routes);
    if (errors.length) return { ok: false, errors: errors };
    localStorage.setItem('stellwerk-editor-scenario', JSON.stringify(serialize()));
    state.dirty = false;
    return { ok: true, errors: [] };
  }

  function load(text) {
    const data = JSON.parse(text);
    if (!data || data.format !== 'stellwerk-editor-scenario' || ![2, 3].includes(data.version) || !Array.isArray(data.components)) throw new Error('Invalid scenario format.');
    const links = Array.isArray(data.connections) ? data.connections.map(connection => ({ id: connection.id, from: connection.from, to: connection.to, fromEndpoint: connection.fromEndpoint || null, toEndpoint: connection.toEndpoint || null })) : [];
    const routes = Array.isArray(data.routes) ? data.routes : [];
    data.components.forEach(component => {
      if (!('elementNumber' in component)) component.elementNumber = null;
      if (!('swWert' in component)) component.swWert = null;
      if (!('richtung' in component)) component.richtung = null;
      if (!('scale' in component)) component.scale = null;
      if (!('color' in component)) component.color = null;
    });
    const errors = validate(data.components, links, routes);
    if (errors.length) throw new Error(errors.join(' '));
    state.components = data.components;
    state.connections = links;
    state.routes = routes;
    state.projectName = data.projectName || 'Untitled layout';
    state.scale = data.scale || '1:1';
    state.selectedId = null;
    state.selectedIds = [];
    state.selectedConnectionId = null;
    state.selectedRouteId = null;
    state.changeCount = 0;
    state.dirty = false;
    return data;
  }

  function clear() {
    state.components = [];
    state.connections = [];
    state.routes = [];
    state.selectedId = null;
    state.selectedIds = [];
    state.selectedConnectionId = null;
    state.selectedRouteId = null;
    state.projectName = 'Untitled layout';
    state.scale = '1:1';
    state.changeCount = 0;
    state.dirty = false;
  }

  window.EditorModel = {
    CATALOG: catalog,
    BOUNDS: BOUNDS,
    TRACK_MODULES: TRACK_MODULES,
    state: state,
    getCatalogEntry: getCatalogEntry,
    makeComponent: makeComponent,
    makeTrack: makeTrack,
    makeTrackModule: makeTrackModule,
    trackModuleGeometry: trackModuleGeometry,
    nextTrackPlacement: nextTrackPlacement,
    autoConnectTracks: autoConnectTracks,
    attachSignalToTrack: attachSignalToTrack,
    attachNearestTrack: attachNearestTrack,
    isSignalComponent: isSignalComponent,
    getComponent: getComponent,
    endpoints: endpoints,
    endpointPoint: endpointPoint,
    nearestEndpoint: nearestEndpoint,
    moveComponent: moveComponent,
    select: select,
    clearSelection: clearSelection,
    removeComponent: removeComponent,
    deleteSelected: deleteSelected,
    addConnection: addConnection,
    removeConnection: removeConnection,
    connectionEndpoints: connectionEndpoints,
    setField: setField,
    renumberEnr: renumberEnr,
    findPath: findPath,
    signalComponents: signalComponents,
    addRoute: addRoute,
    generateRoutes: generateRoutes,
    removeRoute: removeRoute,
    setRouteMode: setRouteMode,
    routePoints: routePoints,
    validate: validate,
    warnings: warnings,
    serialize: serialize,
    save: save,
    load: load,
    clear: clear
  };
})();
