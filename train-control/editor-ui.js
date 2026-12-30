(function () {
  'use strict';
  const model = window.EditorModel;
  const renderer = window.EditorRenderer;
  const canvas = document.getElementById('editorCanvas');
  const layer = document.getElementById('componentsLayer');
  const overlay = document.getElementById('overlayLayer');
  const SNAP = 20;
  const DRAFT_KEY = 'stellwerk-editor-scenario';
  const PROJECTS_KEY = 'stellwerk-editor-projects';
  const toolButtons = { straight: 'toolStraight', curve: 'toolCurve', connect: 'connectTool', area: 'areaTool', pan: 'panTool' };
  let tool = 'select';
  let trackPoints = [];
  let connectStart = null;
  let dragState = null;
  let areaState = null;
  let panState = null;
  let history = [];
  let future = [];
  let previewFrame = null;
  let view = { x: 0, y: 0, w: 1200, h: 700 };

  function message(text, isError) {
    const box = document.getElementById('message');
    box.textContent = text;
    box.className = isError ? 'error' : 'success';
    box.style.display = 'block';
  }

  function clamp(value, minimum, maximum) { return Math.max(minimum, Math.min(maximum, value)); }
  function snap(value) { return Math.round(value / SNAP) * SNAP; }
  function selectedComponent() { return model.getComponent(model.state.selectedId); }

  function svgPoint(event) {
    const point = canvas.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(canvas.getScreenCTM().inverse());
  }

  function updateViewBox() {
    canvas.setAttribute('viewBox', view.x + ' ' + view.y + ' ' + view.w + ' ' + view.h);
  }

  function snapshot() { return JSON.stringify(model.serialize()); }

  function checkpoint() {
    history.push(snapshot());
    if (history.length > 40) history.shift();
    future = [];
    updateUndoButtons();
  }

  function restore(text) {
    model.load(text);
    stopPreview();
    refresh();
  }

  function undo() {
    if (!history.length) return;
    future.push(snapshot());
    restore(history.pop());
    message('Undo applied.', false);
  }

  function redo() {
    if (!future.length) return;
    history.push(snapshot());
    restore(future.pop());
    message('Redo applied.', false);
  }

  function updateUndoButtons() {
    document.getElementById('undoButton').disabled = !history.length;
    document.getElementById('redoButton').disabled = !future.length;
  }

  function markDirty() {
    model.state.changeCount += 1;
    model.state.dirty = true;
  }

  function refreshInspector() {
    const component = selectedComponent();
    document.getElementById('inspectorEmpty').hidden = Boolean(component);
    document.getElementById('inspectorFields').hidden = !component;
    if (!component) return;
    document.getElementById('componentId').value = component.id;
    document.getElementById('componentType').value = component.type;
    document.getElementById('componentName').value = component.name;
    document.getElementById('componentX').value = component.position.x;
    document.getElementById('componentY').value = component.position.y;
    document.getElementById('componentEnr').value = component.elementNumber === null || component.elementNumber === undefined ? '' : component.elementNumber;
    document.getElementById('componentEnr').disabled = component.catalogId === 'gleis';
    document.getElementById('componentSwWert').value = component.swWert === null || component.swWert === undefined ? '' : component.swWert;
    document.getElementById('componentRichtung').value = component.richtung || '';
    document.getElementById('componentScale').value = component.scale || '';
    const info = document.getElementById('catalogInfo');
    if (component.catalogId === 'gleis') info.textContent = 'Track geometry and length are defined by the selected points.';
    else {
      const entry = model.getCatalogEntry(component.catalogId);
      let text = '';
      if (!entry || !entry.verified) text = 'Official attribute check pending. No values have been invented.';
      else text = 'ENR: ' + entry.attributes.enr + ' | SW-Wert: ' + entry.attributes.swWert + ' | Richtung: ' + entry.attributes.richtung;
      if (component.trackId) text += ' | Attached to track ' + component.trackId;
      info.textContent = text;
    }
  }

  function renderConnectionList() {
    const box = document.getElementById('connectionList');
    box.replaceChildren();
    if (!model.state.connections.length) { box.textContent = 'No connections'; return; }
    model.state.connections.forEach(connection => {
      const row = document.createElement('div');
      row.className = 'list-item';
      const text = document.createElement('span');
      text.textContent = connection.id + ': ' + connection.from + ' ↔ ' + connection.to;
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', () => { checkpoint(); model.removeConnection(connection.id); refresh(); message('Connection deleted.', false); });
      row.appendChild(text); row.appendChild(remove); box.appendChild(row);
    });
  }

  function renderRouteList() {
    const box = document.getElementById('routeList');
    box.replaceChildren();
    if (!model.state.routes.length) { box.textContent = 'No routes. Click Find Routes.'; return; }
    model.state.routes.forEach(route => {
      const row = document.createElement('div');
      row.className = 'list-item';
      row.style.cursor = 'pointer';
      if (model.state.selectedRouteId === route.id) row.style.background = '#ccfbf1';
      const text = document.createElement('span');
      text.textContent = route.id + ': ' + route.start + ' → ' + route.end;
      text.addEventListener('click', () => { model.state.selectedRouteId = route.id; model.state.selectedConnectionId = null; refresh(); });
      const mode = document.createElement('select');
      ['auto', 'Rf', 'ZF'].forEach(value => { const option = document.createElement('option'); option.value = value; option.textContent = value; mode.appendChild(option); });
      mode.value = route.mode;
      mode.addEventListener('change', () => { checkpoint(); model.setRouteMode(route.id, mode.value); refresh(); });
      const remove = document.createElement('button');
      remove.type = 'button';
      remove.textContent = 'Delete';
      remove.addEventListener('click', () => { checkpoint(); model.removeRoute(route.id); refresh(); message('Route deleted.', false); });
      row.appendChild(text); row.appendChild(mode); row.appendChild(remove); box.appendChild(row);
    });
  }

  function updateStatus() {
    const errors = model.validate(model.state.components, model.state.connections, model.state.routes);
    const warnings = model.warnings(model.state.components, model.state.connections);
    const status = document.getElementById('validationStatus');
    status.textContent = errors.length ? errors.length + ' error(s)' : warnings.length ? 'Valid (' + warnings.length + ' warning(s))' : 'Valid';
    status.className = 'status ' + (errors.length ? 'invalid' : 'valid');
    document.getElementById('canvasStatus').textContent = model.state.components.length + ' components';
    document.getElementById('changeStatus').textContent = model.state.changeCount + ' changes';
    const box = document.getElementById('warningBox');
    box.textContent = errors.length ? errors.join(' ') : warnings.length ? warnings.join(' ') : 'No warnings.';
    return errors;
  }

  function refresh() {
    renderer.render(model.state.components, model.state.selectedId);
    refreshInspector();
    renderConnectionList();
    renderRouteList();
    updateStatus();
    updateUndoButtons();
    document.getElementById('projectName').value = model.state.projectName;
    try { localStorage.setItem(DRAFT_KEY, JSON.stringify(model.serialize())); } catch (error) { /* storage may be unavailable */ }
  }

  function showValidation() {
    const errors = updateStatus();
    const warnings = model.warnings(model.state.components, model.state.connections);
    if (errors.length) message(errors.join(' '), true);
    else message(warnings.length ? 'Layout is valid with warnings.' : 'Layout is valid.', false);
    return errors;
  }

  function defaultPosition() {
    const count = model.state.components.length;
    return { x: snap(140 + (count % 5) * 190), y: snap(120 + Math.floor(count / 5) * 140) };
  }

  function addComponent(catalogId, position) {
    try {
      let point = position || defaultPosition();
      if (!position && model.isSignalComponent({ catalogId: catalogId })) {
        const tracks = model.state.components.filter(component => component.catalogId === 'gleis');
        const selectedTrack = tracks.find(track => model.state.selectedIds.includes(track.id)) || tracks[tracks.length - 1];
        if (selectedTrack) point = selectedTrack.position;
      }
      checkpoint();
      const component = model.makeComponent(catalogId, clamp(snap(point.x), 20, 1180), clamp(snap(point.y), 20, 680));
      model.select(component.id, false);
      refresh();
      message(component.id + (component.trackId ? ' added and attached to ' + component.trackId : ' added.'), false);
    } catch (error) { message(error.message, true); }
  }

  function addTrackModule(kind, position) {
    try {
      const point = position || model.nextTrackPlacement(kind);
      checkpoint();
      const component = model.makeTrackModule(kind, clamp(snap(point.x), 20, 1180), clamp(snap(point.y), 20, 680));
      model.select(component.id, false);
      refresh();
      message(component.id + ' ' + kind + ' module placed. Check Connections for automatic joins.', false);
    } catch (error) { message(error.message, true); }
  }

  function buildPalette() {
    const container = document.getElementById('paletteGroups');
    container.replaceChildren();
    const trackGroup = document.createElement('div');
    trackGroup.className = 'palette-group';
    const trackHeading = document.createElement('h3');
    trackHeading.textContent = 'Track modules';
    trackGroup.appendChild(trackHeading);
    Object.entries(model.TRACK_MODULES || {}).forEach(entry => {
      const kind = entry[0];
      const definition = entry[1];
      const button = document.createElement('button');
      button.className = 'palette-item track-module-item';
      button.type = 'button';
      button.draggable = true;
      button.dataset.trackModule = kind;
      button.textContent = definition.label;
      button.title = 'Modular track piece: place and auto-connect at endpoints';
      button.addEventListener('click', () => addTrackModule(kind));
      button.addEventListener('dragstart', event => {
        event.dataTransfer.setData('text/plain', JSON.stringify({ trackModule: kind }));
        event.dataTransfer.effectAllowed = 'copy';
      });
      trackGroup.appendChild(button);
    });
    const trackContainer = document.getElementById('trackModules') || container;
    trackContainer.replaceChildren();
    trackContainer.appendChild(trackGroup);
    const group = document.createElement('div');
    group.className = 'palette-group';
    const heading = document.createElement('h3');
    heading.textContent = 'StellwerkSim elements';
    group.appendChild(heading);
    model.CATALOG.forEach(entry => {
      const button = document.createElement('button');
      button.className = 'palette-item catalog-item';
      button.draggable = true;
      button.type = 'button';
      button.dataset.catalogId = entry.id;
      if (entry.image) {
        const thumbnail = document.createElement('img');
        thumbnail.className = 'palette-thumb';
        thumbnail.src = entry.image;
        thumbnail.alt = entry.name;
        button.appendChild(thumbnail);
      }
      button.appendChild(document.createTextNode(entry.name));
      button.title = entry.verified ? 'Official attributes verified' : 'Attribute check pending';
      button.addEventListener('click', () => addComponent(entry.id));
      button.addEventListener('dragstart', event => {
        event.dataTransfer.setData('text/plain', JSON.stringify({ catalogId: entry.id }));
        event.dataTransfer.effectAllowed = 'copy';
      });
      group.appendChild(button);
    });
    container.appendChild(group);
  }

  document.getElementById('catalogSearch').addEventListener('input', event => {
    const query = event.target.value.trim().toLowerCase();
    document.querySelectorAll('.catalog-item').forEach(button => {
      button.hidden = Boolean(query) && !button.textContent.toLowerCase().includes(query);
    });
  });

  function setTool(nextTool) {
    tool = tool === nextTool ? 'select' : nextTool;
    trackPoints = [];
    connectStart = null;
    areaState = null;
    panState = null;
    Object.keys(toolButtons).forEach(name => {
      const button = document.getElementById(toolButtons[name]);
      if (button) button.classList.toggle('active', tool === name);
    });
    const messages = {
      straight: 'Straight Gleis: click two points.',
      curve: 'Curved Gleis: click start, control point and end.',
      connect: 'Connect: click the first component, then the second. Enter/Space also works when focused.',
      area: 'Select Area: drag a rectangle around components.',
      pan: 'Pan: drag the canvas.',
      select: 'Select tool active.'
    };
    message(messages[tool] || messages.select, false);
  }

  Object.keys(toolButtons).forEach(name => {
    document.getElementById(toolButtons[name]).addEventListener('click', () => setTool(name));
  });

  function connectComponents(id) {
    if (!connectStart) { connectStart = id; message('Click the second component.', false); return; }
    if (connectStart === id) { message('Choose a different component.', true); return; }
    try {
      checkpoint();
      const connection = model.addConnection(connectStart, id);
      connectStart = null;
      refresh();
      message('Connection ' + connection.id + ' created.', false);
    } catch (error) { message(error.message, true); }
  }

  function addTrackPoint(point) {
    const location = { x: clamp(snap(point.x), 20, 1180), y: clamp(snap(point.y), 20, 680) };
    trackPoints.push(location);
    const needed = tool === 'curve' ? 3 : 2;
    if (trackPoints.length < needed) { message('Track point ' + trackPoints.length + ' of ' + needed + '.', false); return; }
    try {
      checkpoint();
      const component = model.makeTrack(trackPoints.map(item => [item.x, item.y]));
      model.select(component.id, false);
      trackPoints = [];
      refresh();
      message(component.id + ' track created.', false);
    } catch (error) { trackPoints = []; message(error.message, true); }
  }

  canvas.addEventListener('click', event => {
    if (tool !== 'straight' && tool !== 'curve') return;
    if (event.target.closest && event.target.closest('.component')) return;
    addTrackPoint(svgPoint(event));
  });

  layer.addEventListener('click', event => {
    if (tool !== 'connect') return;
    const group = event.target.closest('.component');
    if (!group) return;
    connectComponents(group.dataset.id);
  });

  document.getElementById('connectionsLayer').addEventListener('click', event => {
    const line = event.target.closest('.connection-line');
    if (!line) return;
    model.state.selectedConnectionId = line.dataset.connectionId;
    model.state.selectedId = null;
    model.state.selectedIds = [];
    model.state.selectedRouteId = null;
    refresh();
    message('Connection ' + line.dataset.connectionId + ' selected. Press Delete to remove it.', false);
  });

  canvas.addEventListener('dragover', event => event.preventDefault());
  canvas.addEventListener('drop', event => {
    event.preventDefault();
    try {
      const data = JSON.parse(event.dataTransfer.getData('text/plain'));
      const point = svgPoint(event);
      if (data.trackModule) addTrackModule(data.trackModule, { x: point.x, y: point.y });
      else addComponent(data.catalogId, { x: point.x, y: point.y });
    } catch (error) { message('Could not read the dropped component.', true); }
  });

  layer.addEventListener('pointerdown', event => {
    const group = event.target.closest('.component');
    if (!group) return;
    if (tool !== 'select') return;
    const component = model.getComponent(group.dataset.id);
    if (!component) return;
    if (event.shiftKey) model.select(component.id, true);
    else if (!model.state.selectedIds.includes(component.id)) model.select(component.id, false);
    else model.state.selectedId = component.id;
    checkpoint();
    dragState = {
      startX: event.clientX,
      startY: event.clientY,
      initial: model.state.selectedIds.map(id => { const item = model.getComponent(id); return { id: id, x: item.position.x, y: item.position.y }; })
    };
    canvas.setPointerCapture(event.pointerId);
    refresh();
  });

  canvas.addEventListener('pointerdown', event => {
    if (tool === 'pan') {
      panState = { startX: event.clientX, startY: event.clientY, viewX: view.x, viewY: view.y };
      canvas.setPointerCapture(event.pointerId);
    } else if (tool === 'area' && !(event.target.closest && event.target.closest('.component'))) {
      const point = svgPoint(event);
      areaState = { x: point.x, y: point.y, rect: null };
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('class', 'selection-rect');
      overlay.appendChild(rect);
      areaState.rect = rect;
      canvas.setPointerCapture(event.pointerId);
    }
  });

  canvas.addEventListener('pointermove', event => {
    const bounds = canvas.getBoundingClientRect();
    if (panState) {
      const dx = (event.clientX - panState.startX) * view.w / bounds.width;
      const dy = (event.clientY - panState.startY) * view.h / bounds.height;
      view.x = panState.viewX - dx;
      view.y = panState.viewY - dy;
      updateViewBox();
      return;
    }
    if (areaState && areaState.rect) {
      const point = svgPoint(event);
      const x = Math.min(areaState.x, point.x);
      const y = Math.min(areaState.y, point.y);
      const width = Math.abs(point.x - areaState.x);
      const height = Math.abs(point.y - areaState.y);
      ['x', 'y', 'width', 'height'].forEach(key => areaState.rect.setAttribute(key, { x: x, y: y, width: width, height: height }[key]));
      areaState.box = { x: x, y: y, width: width, height: height };
      return;
    }
    if (dragState) {
      const dx = (event.clientX - dragState.startX) * view.w / bounds.width;
      const dy = (event.clientY - dragState.startY) * view.h / bounds.height;
      const movedTrackIds = new Set(dragState.initial.filter(item => {
        const component = model.getComponent(item.id);
        return component && component.catalogId === 'gleis';
      }).map(item => item.id));
      dragState.initial.forEach(item => {
        const component = model.getComponent(item.id);
        if (component && component.trackId && movedTrackIds.has(component.trackId)) return;
        model.moveComponent(item.id, clamp(snap(item.x + dx), 20, 1180), clamp(snap(item.y + dy), 20, 680));
      });
      renderer.render(model.state.components, model.state.selectedId);
      refreshInspector();
    }
  });

  canvas.addEventListener('pointerup', () => {
    if (panState) { panState = null; return; }
    if (areaState) {
      if (areaState.box) {
        const box = areaState.box;
        const ids = model.state.components.filter(component => {
          if (component.catalogId === 'gleis') {
            return component.geometry.points.some(point => point[0] >= box.x && point[0] <= box.x + box.width && point[1] >= box.y && point[1] <= box.y + box.height);
          }
          return component.position.x >= box.x && component.position.x <= box.x + box.width && component.position.y >= box.y && component.position.y <= box.y + box.height;
        }).map(component => component.id);
        model.state.selectedIds = ids;
        model.state.selectedId = ids[ids.length - 1] || null;
      }
      if (areaState.rect) areaState.rect.remove();
      areaState = null;
      refresh();
      return;
    }
    if (dragState) {
      dragState = null;
      markDirty();
      refresh();
    }
  });

  layer.addEventListener('keydown', event => {
    const group = event.target.closest('.component');
    if (!group) return;
    const component = model.getComponent(group.dataset.id);
    if (!component) return;
    if (tool === 'connect' && (event.key === 'Enter' || event.key === ' ')) {
      event.preventDefault();
      connectComponents(component.id);
      return;
    }
    const movements = { ArrowLeft: [-SNAP, 0], ArrowRight: [SNAP, 0], ArrowUp: [0, -SNAP], ArrowDown: [0, SNAP] };
    if (movements[event.key]) {
      event.preventDefault();
      checkpoint();
      const movement = movements[event.key];
      const ids = model.state.selectedIds.includes(component.id) ? model.state.selectedIds.slice() : [component.id];
      ids.forEach(id => {
        const item = model.getComponent(id);
        if (item) model.moveComponent(id, clamp(snap(item.position.x + movement[0]), 20, 1180), clamp(snap(item.position.y + movement[1]), 20, 680));
      });
      markDirty();
      const focusId = component.id;
      refresh();
      const moved = layer.querySelector('.component[data-id="' + focusId + '"]');
      if (moved) moved.focus();
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      checkpoint();
      model.deleteSelected();
      refresh();
    }
  });

  document.addEventListener('keydown', event => {
    const tag = document.activeElement && document.activeElement.tagName;
    const typing = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    if (event.key === 'Escape') {
      tool = 'select';
      trackPoints = [];
      connectStart = null;
      if (areaState && areaState.rect) areaState.rect.remove();
      areaState = null;
      panState = null;
      Object.keys(toolButtons).forEach(name => { const button = document.getElementById(toolButtons[name]); if (button) button.classList.remove('active'); });
      message('Tool cancelled.', false);
      return;
    }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') { event.preventDefault(); if (event.shiftKey) redo(); else undo(); return; }
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y') { event.preventDefault(); redo(); return; }
    if (typing) return;
    if (event.key === 'Delete' || event.key === 'Backspace') {
      if (model.state.selectedConnectionId) { event.preventDefault(); checkpoint(); model.removeConnection(model.state.selectedConnectionId); refresh(); message('Connection deleted.', false); }
      else if (model.state.selectedRouteId) { event.preventDefault(); checkpoint(); model.removeRoute(model.state.selectedRouteId); refresh(); message('Route deleted.', false); }
      else if (model.state.selectedIds.length) { event.preventDefault(); checkpoint(); model.deleteSelected(); refresh(); message('Components deleted.', false); }
    }
  });

  document.getElementById('componentName').addEventListener('change', event => {
    const component = selectedComponent();
    if (!component) return;
    checkpoint();
    try { model.setField(component.id, 'name', event.target.value); refresh(); } catch (error) { message(error.message, true); }
  });
  document.getElementById('componentX').addEventListener('change', event => {
    const component = selectedComponent();
    if (!component) return;
    checkpoint();
    model.moveComponent(component.id, clamp(snap(Number(event.target.value)), 20, 1180), component.position.y);
    markDirty(); refresh();
  });
  document.getElementById('componentY').addEventListener('change', event => {
    const component = selectedComponent();
    if (!component) return;
    checkpoint();
    model.moveComponent(component.id, component.position.x, clamp(snap(Number(event.target.value)), 20, 680));
    markDirty(); refresh();
  });
  [['componentEnr', 'elementNumber'], ['componentSwWert', 'swWert'], ['componentRichtung', 'richtung'], ['componentScale', 'scale']].forEach(item => {
    document.getElementById(item[0]).addEventListener('change', event => {
      const component = selectedComponent();
      if (!component) return;
      checkpoint();
      try { model.setField(component.id, item[1], event.target.value); refresh(); } catch (error) { message(error.message, true); refresh(); }
    });
  });
  document.getElementById('applyColor').addEventListener('click', () => {
    if (!model.state.selectedIds.length) { message('Select components first.', true); return; }
    checkpoint();
    const color = document.getElementById('blockColor').value;
    model.state.selectedIds.forEach(id => { const component = model.getComponent(id); if (component) component.color = color; });
    markDirty(); refresh();
  });
  document.getElementById('deleteComponent').addEventListener('click', () => {
    if (!model.state.selectedIds.length && !model.state.selectedId) { message('Select components first.', true); return; }
    checkpoint();
    model.deleteSelected();
    refresh();
  });

  document.getElementById('undoButton').addEventListener('click', undo);
  document.getElementById('redoButton').addEventListener('click', redo);
  document.getElementById('validateScenario').addEventListener('click', showValidation);
  document.getElementById('saveScenario').addEventListener('click', () => {
    const result = model.save();
    if (result.ok) { message('Scenario saved in this browser.', false); refresh(); }
    else message(result.errors.join(' '), true);
  });
  document.getElementById('exportScenario').addEventListener('click', () => {
    const errors = model.validate(model.state.components, model.state.connections, model.state.routes);
    if (errors.length) { message(errors.join(' '), true); return; }
    const blob = new Blob([JSON.stringify(model.serialize(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url; link.download = 'layout.json'; link.click();
    URL.revokeObjectURL(url);
    message('Layout exported as JSON.', false);
  });
  document.getElementById('loadScenario').addEventListener('change', event => {
    const file = event.target.files[0];
    if (!file) return;
    file.text().then(text => { model.load(text); history = []; future = []; refresh(); message('Scenario loaded.', false); })
      .catch(error => message(error.message, true)).finally(() => { event.target.value = ''; });
  });
  document.getElementById('newScenario').addEventListener('click', () => {
    if (model.state.components.length && !window.confirm('Start a new empty layout?')) return;
    model.clear(); history = []; future = []; stopPreview(); refresh(); message('New empty layout created.', false);
  });

  document.getElementById('renumberEnr').addEventListener('click', () => {
    checkpoint();
    const count = model.renumberEnr();
    refresh();
    message('ENR renumbered for ' + count + ' components.', false);
  });

  document.getElementById('findRoutes').addEventListener('click', () => {
    checkpoint();
    const count = model.generateRoutes();
    refresh();
    message(count ? count + ' route(s) found.' : 'No connected signal routes found.', !count);
  });

  function stopPreview() {
    if (previewFrame) cancelAnimationFrame(previewFrame);
    previewFrame = null;
    overlay.querySelectorAll('.preview-marker').forEach(marker => marker.remove());
  }

  function startPreview(route) {
    stopPreview();
    const points = model.routePoints(route);
    if (points.length < 2) { message('No path points for this route.', true); return; }
    const marker = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    marker.setAttribute('class', 'preview-marker');
    marker.setAttribute('r', '9');
    overlay.appendChild(marker);
    let segment = 0;
    let progress = 0;
    let previous = performance.now();
    const speeds = [];
    points.forEach((point, index) => {
      if (index === 0) return;
      speeds.push(Math.hypot(point[0] - points[index - 1][0], point[1] - points[index - 1][1]));
    });
    function frame(now) {
      const dt = Math.min(50, now - previous) / 1000;
      previous = now;
      progress += dt * 140;
      while (segment < speeds.length && progress > speeds[segment]) { progress -= speeds[segment]; segment += 1; }
      if (segment >= speeds.length) { marker.setAttribute('cx', points[points.length - 1][0]); marker.setAttribute('cy', points[points.length - 1][1]); previewFrame = null; message('Preview finished.', false); return; }
      const start = points[segment], end = points[segment + 1];
      const ratio = speeds[segment] ? progress / speeds[segment] : 0;
      marker.setAttribute('cx', start[0] + (end[0] - start[0]) * ratio);
      marker.setAttribute('cy', start[1] + (end[1] - start[1]) * ratio);
      previewFrame = requestAnimationFrame(frame);
    }
    previewFrame = requestAnimationFrame(frame);
    message('Previewing ' + route.id + ' (preview only).', false);
  }

  document.getElementById('previewRoute').addEventListener('click', () => {
    if (previewFrame) { stopPreview(); message('Preview stopped.', false); return; }
    const route = model.state.routes.find(item => item.id === model.state.selectedRouteId);
    if (!route) { message('Select a route in the route list first.', true); return; }
    startPreview(route);
  });

  function getProjects() {
    try { return JSON.parse(localStorage.getItem(PROJECTS_KEY) || '{}'); } catch (error) { return {}; }
  }

  function refreshProjectList() {
    const select = document.getElementById('projectList');
    const projects = getProjects();
    select.replaceChildren();
    Object.keys(projects).forEach(name => { const option = document.createElement('option'); option.value = name; option.textContent = name; select.appendChild(option); });
    if (model.state.projectName && projects[model.state.projectName]) select.value = model.state.projectName;
  }

  document.getElementById('saveProject').addEventListener('click', () => {
    const name = document.getElementById('projectName').value.trim() || 'Untitled layout';
    model.state.projectName = name;
    const projects = getProjects();
    projects[name] = JSON.parse(snapshot());
    try { localStorage.setItem(PROJECTS_KEY, JSON.stringify(projects)); } catch (error) { message('Could not save project.', true); return; }
    refreshProjectList();
    document.getElementById('projectList').value = name;
    refresh();
    message('Project "' + name + '" saved.', false);
  });

  document.getElementById('loadProject').addEventListener('click', () => {
    const name = document.getElementById('projectList').value;
    const projects = getProjects();
    if (!projects[name]) { message('Choose a saved project first.', true); return; }
    try { model.load(JSON.stringify(projects[name])); history = []; future = []; stopPreview(); refresh(); message('Project "' + name + '" loaded.', false); }
    catch (error) { message(error.message, true); }
  });

  document.getElementById('projectName').addEventListener('change', event => { model.state.projectName = event.target.value.trim() || 'Untitled layout'; markDirty(); });

  document.getElementById('zoomIn').addEventListener('click', () => { view.w = clamp(view.w * 0.8, 300, 2400); view.h = view.w * 700 / 1200; updateViewBox(); });
  document.getElementById('zoomOut').addEventListener('click', () => { view.w = clamp(view.w * 1.25, 300, 2400); view.h = view.w * 700 / 1200; updateViewBox(); });
  document.getElementById('zoomReset').addEventListener('click', () => { view = { x: 0, y: 0, w: 1200, h: 700 }; updateViewBox(); });

  function addTemplateComponent(catalogId, x, y) { return model.makeComponent(catalogId, x, y); }

  function insertTemplate(kind) {
    checkpoint();
    try {
      if (kind === 'single') {
        const track = model.makeTrack([[300, 300], [620, 300]]);
        const left = addTemplateComponent('signal', 260, 300);
        const right = addTemplateComponent('signal', 660, 300);
        model.addConnection(track.id, left.id); model.addConnection(track.id, right.id);
      } else if (kind === 'double') {
        [280, 360].forEach(y => {
          const track = model.makeTrack([[300, y], [620, y]]);
          const left = addTemplateComponent('signal', 260, y);
          const right = addTemplateComponent('signal', 660, y);
          model.addConnection(track.id, left.id); model.addConnection(track.id, right.id);
        });
      } else if (kind === 'switch') {
        const first = model.makeTrack([[260, 340], [520, 340]]);
        const second = model.makeTrack([[520, 340], [780, 280]]);
        const point = addTemplateComponent('weiche', 520, 340);
        model.addConnection(first.id, point.id); model.addConnection(point.id, second.id);
      } else if (kind === 'crossing') {
        [300, 360].forEach(y => {
          const track = model.makeTrack([[300, y], [620, y]]);
          const crossing = addTemplateComponent('bahnuebergang', 460, y);
          model.addConnection(track.id, crossing.id);
        });
      } else if (kind === 'protection') {
        const signal = addTemplateComponent('signal', 450, 300);
        const button = addTemplateComponent('signal-schutzsignalknopf', 560, 300);
        model.addConnection(signal.id, button.id);
      }
      model.state.selectedIds = []; model.state.selectedId = null;
      refresh();
      message('Template inserted.', false);
    } catch (error) { message(error.message, true); }
  }

  document.getElementById('insertTemplate').addEventListener('click', () => insertTemplate(document.getElementById('templateSelect').value));

  window.addEventListener('beforeunload', event => {
    if (model.state.dirty) { event.preventDefault(); event.returnValue = ''; }
  });

  window.__editorDebug = () => ({
    components: model.state.components,
    connections: model.state.connections,
    routes: model.state.routes,
    selectedId: model.state.selectedId,
    selectedIds: model.state.selectedIds,
    selectedConnectionId: model.state.selectedConnectionId,
    selectedRouteId: model.state.selectedRouteId,
    tool: tool,
    errors: model.validate(model.state.components, model.state.connections, model.state.routes),
    warnings: model.warnings(model.state.components, model.state.connections)
  });

  buildPalette();
  refreshProjectList();
  refresh();
  showValidation();
})();
