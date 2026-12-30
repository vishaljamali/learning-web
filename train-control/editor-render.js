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

  function drawTrack(group, component) {
    const points = component.geometry.points;
    const startX = points[0][0] - component.position.x;
    const startY = points[0][1] - component.position.y;
    const endX = points[1][0] - component.position.x;
    const endY = points[1][1] - component.position.y;
    group.appendChild(element('line', { x1: startX, y1: startY, x2: endX, y2: endY, 'class': 'track-line' }));
    group.appendChild(label(component.id, 0, 38));
  }

  function drawCatalogComponent(group, component) {
    const entry = window.EditorModel.getCatalogEntry(component.catalogId);
    if (entry && entry.image) {
      group.appendChild(element('image', { href: entry.image, x: -45, y: -30, width: 90, height: 60, preserveAspectRatio: 'xMidYMid meet' }));
      group.appendChild(label(component.type, 0, 42, 'catalog-name'));
      group.appendChild(label(component.id, 0, 56));
    } else {
      group.appendChild(element('rect', { x: -72, y: -20, width: 144, height: 40, rx: 5, 'class': 'catalog-shape' }));
      group.appendChild(label(component.type, 0, 5, 'catalog-name'));
      group.appendChild(label(component.id, 0, 38));
    }
    if (entry && !entry.verified) group.appendChild(label('attribute check pending', 0, -34, 'unresolved-label'));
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
    const bounds = component.catalogId === 'gleis' ? { x: -80, y: -30, width: 160, height: 70 } : { x: -76, y: -32, width: 152, height: 76 };
    group.appendChild(element('rect', { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height, rx: 5, 'class': 'selection-box' }));
    if (component.catalogId === 'gleis') drawTrack(group, component);
    else drawCatalogComponent(group, component);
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
