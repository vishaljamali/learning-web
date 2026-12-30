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

  function drawTrack(group, component, selected) {
    const points = component.geometry.points.map(point => [point[0] - component.position.x, point[1] - component.position.y]);
    if (points.length === 3) {
      const d = 'M ' + points[0][0] + ' ' + points[0][1] + ' Q ' + points[1][0] + ' ' + points[1][1] + ' ' + points[2][0] + ' ' + points[2][1];
      group.appendChild(element('path', { d: d, 'class': 'track-base', fill: 'none' }));
      group.appendChild(element('path', { d: d, 'class': 'track-inner', fill: 'none' }));
    } else {
      const dx = points[1][0] - points[0][0];
      const dy = points[1][1] - points[0][1];
      const length = Math.hypot(dx, dy);
      const ux = length ? dx / length : 0;
      const uy = length ? dy / length : 0;
      const count = Math.max(1, Math.floor(length / 20));
      for (let index = 0; index <= count; index += 1) {
        const ratio = count ? index / count : 0;
        const cx = points[0][0] + dx * ratio;
        const cy = points[0][1] + dy * ratio;
        group.appendChild(element('line', { x1: cx - uy * 8, y1: cy + ux * 8, x2: cx + uy * 8, y2: cy - ux * 8, 'class': 'track-sleeper' }));
      }
      group.appendChild(element('line', { x1: points[0][0], y1: points[0][1], x2: points[1][0], y2: points[1][1], 'class': 'track-base' }));
      group.appendChild(element('line', { x1: points[0][0], y1: points[0][1], x2: points[1][0], y2: points[1][1], 'class': 'track-inner' }));
    }
    group.appendChild(label(component.id, 0, 42));
    [['A', points[0]], ['B', points[points.length - 1]]].forEach(item => {
      group.appendChild(element('circle', { cx: item[1][0], cy: item[1][1], r: selected ? 6 : 3.5, 'class': 'track-endpoint', 'data-endpoint': item[0] }));
    });
  }

  function drawCatalogComponent(group, component) {
    const entry = window.EditorModel.getCatalogEntry(component.catalogId);
    if (component.color) group.appendChild(element('rect', { x: -52, y: -36, width: 104, height: 78, rx: 8, 'class': 'component-color', fill: component.color }));
    if (component.trackId) group.appendChild(element('circle', { cx: 0, cy: 0, r: 5, 'class': 'attachment-point' }));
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
    const bounds = component.catalogId === 'gleis' ? { x: -90, y: -50, width: 180, height: 110 } : { x: -78, y: -38, width: 156, height: 86 };
    group.appendChild(element('rect', { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height, rx: 5, 'class': 'selection-box' }));
    if (component.catalogId === 'gleis') drawTrack(group, component, selected);
    else drawCatalogComponent(group, component);
    return group;
  }

  function drawConnections(components) {
    const layer = document.getElementById('connectionsLayer');
    if (!layer) return;
    layer.replaceChildren();
    const state = window.EditorModel.state;
    (state.connections || []).forEach(connection => {
      const ends = window.EditorModel.connectionEndpoints(connection, components);
      if (!ends) return;
      const selected = state.selectedConnectionId === connection.id;
      layer.appendChild(element('line', {
        x1: ends[0][0], y1: ends[0][1], x2: ends[1][0], y2: ends[1][1],
        'class': 'connection-line' + (selected ? ' selected' : ''),
        'data-connection-id': connection.id
      }));
      ends.forEach(point => layer.appendChild(element('circle', { cx: point[0], cy: point[1], r: 4, 'class': 'connection-point' })));
    });
  }

  function drawRoutes(components) {
    const layer = document.getElementById('routesLayer');
    if (!layer) return;
    layer.replaceChildren();
    const state = window.EditorModel.state;
    if (!state.selectedRouteId) return;
    const route = (state.routes || []).find(item => item.id === state.selectedRouteId);
    if (!route) return;
    const points = window.EditorModel.routePoints(route);
    if (points.length < 2) return;
    const attribute = points.map(point => point[0] + ',' + point[1]).join(' ');
    layer.appendChild(element('polyline', { points: attribute, 'class': 'route-line', fill: 'none', 'data-route-id': route.id }));
  }

  function render(components, selectedId) {
    const state = window.EditorModel.state;
    const selectedList = state.selectedIds && state.selectedIds.length ? state.selectedIds : (selectedId ? [selectedId] : []);
    drawConnections(components);
    drawRoutes(components);
    const layer = document.getElementById('componentsLayer');
    layer.replaceChildren();
    components.forEach(component => layer.appendChild(drawComponent(component, selectedList.includes(component.id))));
    document.getElementById('emptyHint').style.display = components.length ? 'none' : 'block';
  }

  window.EditorRenderer = { render: render };
})();
