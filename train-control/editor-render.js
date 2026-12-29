(function () {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';

  function element(name, attributes) {
    const node = document.createElementNS(NS, name);
    Object.entries(attributes || {}).forEach(entry => node.setAttribute(entry[0], entry[1]));
    return node;
  }

  function label(text, x, y, className) {
    const node = element('text', { x: x, y: y, 'class': className || 'component-label' });
    node.textContent = text;
    return node;
  }

  function selectionBounds(type) {
    if (type === 'trackSection') return { x: -72, y: -52, width: 144, height: 104 };
    if (type === 'signal') return { x: -22, y: -38, width: 44, height: 62 };
    if (type === 'platform') return { x: -46, y: -20, width: 92, height: 40 };
    if (type === 'levelCrossing') return { x: -26, y: -18, width: 52, height: 36 };
    if (type === 'buffer') return { x: -18, y: -22, width: 36, height: 44 };
    return { x: -22, y: -22, width: 44, height: 44 };
  }

  function drawTrack(group, component) {
    if (component.shape === 'curve') {
      group.appendChild(element('path', { d: 'M -50 40 Q 0 -40 50 40', 'class': 'track-line', fill: 'none' }));
      group.appendChild(element('path', { d: 'M -50 48 Q 0 -32 50 48', 'class': 'track-line secondary', fill: 'none' }));
    } else {
      group.appendChild(element('line', { x1: -60, y1: 0, x2: 60, y2: 0, 'class': 'track-line' }));
      for (let x = -50; x <= 50; x += 20) {
        group.appendChild(element('line', { x1: x, y1: -7, x2: x, y2: 7, 'class': 'sleeper' }));
      }
    }
    group.appendChild(label(component.id, 0, 58));
  }

  function drawPoint(group, component) {
    group.appendChild(element('circle', { cx: 0, cy: 0, r: 15, 'class': 'point-shape' }));
    group.appendChild(label(component.state.position || 'N', 0, 5, 'component-value'));
    group.appendChild(label(component.id, 0, 38));
  }

  function drawSignal(group, component) {
    group.appendChild(element('line', { x1: 0, y1: 12, x2: 0, y2: -20, 'class': 'signal-mast' }));
    group.appendChild(element('circle', { cx: 0, cy: -25, r: 9, 'class': 'signal-light' }));
    group.appendChild(label(component.id, 0, 38));
  }

  function drawCrossing(group, component) {
    group.appendChild(element('rect', { x: -22, y: -12, width: 44, height: 24, rx: 3, 'class': 'crossing-shape' }));
    for (let x = -16; x <= 16; x += 8) {
      group.appendChild(element('line', { x1: x, y1: -10, x2: x, y2: 10, 'class': 'crossing-stripe' }));
    }
    group.appendChild(label(component.id, 0, 38));
  }

  function drawPlatform(group, component) {
    group.appendChild(element('rect', { x: -42, y: -13, width: 84, height: 26, rx: 4, 'class': 'platform-shape' }));
    group.appendChild(label(component.id, 0, 5, 'component-value light'));
    group.appendChild(label(component.id, 0, 38));
  }

  function drawBuffer(group, component) {
    group.appendChild(element('line', { x1: 0, y1: -16, x2: 0, y2: 16, 'class': 'buffer-shape' }));
    group.appendChild(element('line', { x1: -10, y1: 18, x2: 10, y2: 18, 'class': 'buffer-base' }));
    group.appendChild(label(component.id, 0, 38));
  }

  function drawComponent(component, selected) {
    const group = element('g', {
      'class': 'component' + (selected ? ' selected' : ''),
      'data-id': component.id,
      transform: 'translate(' + component.position.x + ' ' + component.position.y + ')',
      tabindex: '0',
      role: 'button',
      'aria-label': component.id + ' ' + component.type
    });
    const bounds = selectionBounds(component.type);
    group.appendChild(element('rect', { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height, rx: 5, 'class': 'selection-box' }));
    if (component.type === 'trackSection') drawTrack(group, component);
    else if (component.type === 'point') drawPoint(group, component);
    else if (component.type === 'signal') drawSignal(group, component);
    else if (component.type === 'levelCrossing') drawCrossing(group, component);
    else if (component.type === 'platform') drawPlatform(group, component);
    else if (component.type === 'buffer') drawBuffer(group, component);
    return group;
  }

  function render(components, selectedId) {
    const layer = document.getElementById('componentsLayer');
    layer.replaceChildren();
    components.forEach(component => layer.appendChild(drawComponent(component, component.id === selectedId)));
    document.getElementById('emptyHint').style.display = components.length ? 'none' : 'block';
  }

  window.EditorRenderer = { render: render };
})();
