(function () {
  'use strict';
  const model = window.EditorModel;
  const renderer = window.EditorRenderer;
  const canvas = document.getElementById('editorCanvas');
  const layer = document.getElementById('componentsLayer');
  let dragState = null;
  let drawStart = null;
  let trackDrawActive = false;
  let connectMode = false;
  let connectStart = null;

  function message(text, isError) {
    const element = document.getElementById('message');
    element.textContent = text;
    element.className = isError ? 'error' : 'success';
    element.style.display = 'block';
  }

  function selectedComponent() {
    return model.getComponent(model.state.selectedId);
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
    const info = document.getElementById('catalogInfo');
    if (component.catalogId === 'gleis') {
      info.textContent = 'Gleis geometry and length are defined by the two user-selected points.';
    } else {
      const entry = model.getCatalogEntry(component.catalogId);
      if (!entry || !entry.verified) info.textContent = 'Official attribute check pending. No values have been invented.';
      else info.textContent = 'ENR: ' + entry.attributes.enr + ' | SW-Wert: ' + entry.attributes.swWert + ' | Richtung: ' + entry.attributes.richtung;
    }
  }

  function refresh() {
    renderer.render(model.state.components, model.state.selectedId);
    document.getElementById('canvasStatus').textContent = model.state.components.length + ' components';
    refreshInspector();
  }

  function showValidation() {
    const errors = model.validate(model.state.components);
    const status = document.getElementById('validationStatus');
    status.textContent = errors.length ? errors.length + ' issue(s)' : 'Valid';
    status.className = 'status ' + (errors.length ? 'invalid' : 'valid');
    if (errors.length) message(errors.join(' '), true);
    else message('Layout is valid.', false);
    return errors;
  }

  function defaultPosition() {
    const count = model.state.components.length;
    return { x: 140 + (count % 5) * 190, y: 120 + Math.floor(count / 5) * 140 };
  }

  function addComponent(catalogId, position) {
    try {
      const point = position || defaultPosition();
      const component = model.makeComponent(catalogId, point.x, point.y);
      model.select(component.id);
      refresh();
      message(component.id + ' added.', false);
    } catch (error) {
      message(error.message, true);
    }
  }

  function svgPoint(event) {
    const point = canvas.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(canvas.getScreenCTM().inverse());
  }

  function clamp(value, minimum, maximum) {
    return Math.max(minimum, Math.min(maximum, value));
  }

  function buildPalette() {
    const container = document.getElementById('paletteGroups');
    container.replaceChildren();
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

  document.getElementById('drawTrackTool').addEventListener('click', () => {
    trackDrawActive = true;
    drawStart = null;
    message('Click the first track point on the canvas.', false);
  });

  canvas.addEventListener('click', event => {
    if (!trackDrawActive) return;
    const point = svgPoint(event);
    const location = { x: clamp(point.x, 20, 1180), y: clamp(point.y, 20, 680) };
    if (!drawStart) {
      drawStart = location;
      message('Click the second track point.', false);
      return;
    }
    try {
      const component = model.makeTrack([[drawStart.x, drawStart.y], [location.x, location.y]]);
      model.select(component.id);
      trackDrawActive = false;
      drawStart = null;
      refresh();
      message(component.id + ' track created.', false);
    } catch (error) {
      message(error.message, true);
    }
  });

  document.getElementById('connectTool').addEventListener('click', () => {
    connectMode = !connectMode;
    connectStart = null;
    message(connectMode ? 'Click the first component to connect.' : 'Connection cancelled.', false);
  });

  layer.addEventListener('click', event => {
    if (!connectMode) return;
    const group = event.target.closest('.component');
    if (!group) return;
    const id = group.dataset.id;
    if (!connectStart) {
      connectStart = id;
      message('Click the second component.', false);
      return;
    }
    if (connectStart === id) {
      message('Choose a different component.', true);
      return;
    }
    try {
      model.addConnection(connectStart, id);
      connectStart = null;
      connectMode = false;
      refresh();
      message('Connection created.', false);
    } catch (error) {
      message(error.message, true);
    }
  });

  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && connectMode) {
      connectMode = false;
      connectStart = null;
      message('Connection cancelled.', false);
    }
  });

  canvas.addEventListener('dragover', event => event.preventDefault());
  canvas.addEventListener('drop', event => {
    event.preventDefault();
    try {
      const data = JSON.parse(event.dataTransfer.getData('text/plain'));
      const point = svgPoint(event);
      addComponent(data.catalogId, { x: clamp(point.x, 70, 1130), y: clamp(point.y, 70, 630) });
    } catch (error) {
      message('Could not read the dropped component.', true);
    }
  });

  layer.addEventListener('pointerdown', event => {
    const group = event.target.closest('.component');
    if (!group) return;
    if (connectMode) return;
    const component = model.getComponent(group.dataset.id);
    if (!component) return;
    model.select(component.id);
    dragState = { id: component.id, startX: event.clientX, startY: event.clientY, x: component.position.x, y: component.position.y };
    canvas.setPointerCapture(event.pointerId);
    refresh();
  });

  canvas.addEventListener('pointermove', event => {
    if (!dragState) return;
    const bounds = canvas.getBoundingClientRect();
    const dx = (event.clientX - dragState.startX) * 1200 / bounds.width;
    const dy = (event.clientY - dragState.startY) * 700 / bounds.height;
    model.moveComponent(dragState.id, clamp(dragState.x + dx, 70, 1130), clamp(dragState.y + dy, 70, 630));
    renderer.render(model.state.components, model.state.selectedId);
    refreshInspector();
  });

  canvas.addEventListener('pointerup', () => {
    if (!dragState) return;
    dragState = null;
    refresh();
  });

  layer.addEventListener('keydown', event => {
    const group = event.target.closest('.component');
    if (!group) return;
    const component = model.getComponent(group.dataset.id);
    if (!component) return;
    const movements = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] };
    if (movements[event.key]) {
      event.preventDefault();
      const movement = movements[event.key];
      model.moveComponent(component.id, clamp(component.position.x + movement[0], 70, 1130), clamp(component.position.y + movement[1], 70, 630));
      refresh();
      const movedGroup = layer.querySelector('.component[data-id="' + component.id + '"]');
      if (movedGroup) movedGroup.focus();
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      model.removeComponent(component.id);
      refresh();
    }
  });

  document.getElementById('componentName').addEventListener('input', event => {
    const component = selectedComponent();
    if (component) component.name = event.target.value;
  });
  document.getElementById('componentX').addEventListener('change', event => {
    const component = selectedComponent();
    if (component) { model.moveComponent(component.id, Number(event.target.value), component.position.y); refresh(); }
  });
  document.getElementById('componentY').addEventListener('change', event => {
    const component = selectedComponent();
    if (component) { model.moveComponent(component.id, component.position.x, Number(event.target.value)); refresh(); }
  });
  document.getElementById('deleteComponent').addEventListener('click', () => {
    if (model.state.selectedId) { model.removeComponent(model.state.selectedId); refresh(); }
  });

  document.getElementById('validateScenario').addEventListener('click', showValidation);
  document.getElementById('saveScenario').addEventListener('click', () => {
    const result = model.save();
    if (result.ok) message('Scenario saved in this browser.', false);
    else message(result.errors.join(' '), true);
  });
  document.getElementById('exportScenario').addEventListener('click', () => {
    const errors = model.validate(model.state.components);
    if (errors.length) { message(errors.join(' '), true); return; }
    const blob = new Blob([JSON.stringify(model.serialize(), null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'layout.json';
    link.click();
    URL.revokeObjectURL(url);
    message('Layout exported as JSON.', false);
  });
  document.getElementById('loadScenario').addEventListener('change', event => {
    const file = event.target.files[0];
    if (!file) return;
    file.text().then(text => {
      model.load(text);
      refresh();
      message('Scenario loaded.', false);
    }).catch(error => message(error.message, true)).finally(() => { event.target.value = ''; });
  });
  document.getElementById('newScenario').addEventListener('click', () => {
    if (model.state.components.length && !window.confirm('Start a new empty layout?')) return;
    model.clear();
    refresh();
    message('New empty layout created.', false);
  });

  window.__editorDebug = () => ({
    components: model.state.components,
    selectedId: model.state.selectedId,
    connections: model.state.connections,
    errors: model.validate(model.state.components, model.state.connections)
  });

  buildPalette();
  refresh();
  showValidation();
})();
