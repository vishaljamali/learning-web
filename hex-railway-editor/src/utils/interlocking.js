import { axialToOffset, offsetToAxial } from './hexMath.js';

const DIRECTIONS = [0, 60, 120, 180, 240, 300];
const DIRECT_NEXT_ERROR = 'Invalid destination: must select the direct next signal along the track';
const DELTAS = {
  0: { q: 1, r: 0 },
  60: { q: 0, r: 1 },
  120: { q: -1, r: 1 },
  180: { q: -1, r: 0 },
  240: { q: 0, r: -1 },
  300: { q: 1, r: -1 },
};

function normalizeDirection(direction) {
  return ((Number(direction) % 360) + 360) % 360;
}

function opposite(direction) {
  return normalizeDirection(direction + 180);
}

function keyOf(hex) {
  return `${hex.q},${hex.r}`;
}

function hexOf(key) {
  const [q, r] = key.split(',').map(Number);
  return { q, r };
}

function inBounds(layout, q, r) {
  const offset = axialToOffset(q, r);
  const axial = offsetToAxial(offset.col, offset.row);
  return axial.q === q && axial.r === r
    && offset.col >= 0 && offset.col < layout.columns
    && offset.row >= 0 && offset.row < layout.rows;
}

function transformPort(port, tile) {
  let direction = normalizeDirection(port + (Number(tile.rotation) || 0));
  if (tile.flipX) direction = normalizeDirection(180 - direction);
  if (tile.flipY) direction = normalizeDirection(-direction);
  return direction;
}

function portsFor(tile, switchState) {
  if (tile.tileId === 'straight') return transformPorts([0, 180], tile);
  if (tile.tileId === 'curve-gentle') return transformPorts([180, 300], tile);
  if (tile.tileId === 'curve-sharp') return transformPorts([180, 240], tile);
  if (tile.tileId === 'switch') {
    return transformPorts(switchState === 'open' ? [180, 300] : [0, 180], tile);
  }
  return [];
}

function configurationsFor(tile) {
  if (tile.tileId !== 'switch') return [{ state: null, ports: portsFor(tile, 'closed') }];
  return ['closed', 'open'].map((state) => ({ state, ports: portsFor(tile, state) }));
}

function transformPorts(ports, tile) {
  return [...new Set(ports.map((port) => transformPort(port, tile)))].sort((a, b) => DIRECTIONS.indexOf(a) - DIRECTIONS.indexOf(b));
}

function directionBetween(from, to) {
  const dq = to.q - from.q;
  const dr = to.r - from.r;
  return DIRECTIONS.find((direction) => {
    const delta = DELTAS[direction];
    return delta.q === dq && delta.r === dr;
  }) ?? null;
}

function lockedSwitchesForPath(tiles, path, startDir) {
  const byCoordinate = new Map(tiles.map((tile) => [keyOf(tile), tile]));
  const locks = [];
  for (let index = 0; index < path.length - 1; index += 1) {
    const hex = path[index];
    const tile = byCoordinate.get(keyOf(hex));
    if (!tile || tile.tileId !== 'switch') continue;
    const incoming = index === 0 ? null : directionBetween(path[index - 1], hex);
    const outgoing = index === path.length - 1 ? null : directionBetween(hex, path[index + 1]);
    const requiredPorts = [];
    if (index === 0) requiredPorts.push(startDir);
    else requiredPorts.push(opposite(incoming));
    if (outgoing !== null) requiredPorts.push(outgoing);
    const matches = configurationsFor(tile).filter((configuration) => (
      requiredPorts.every((port) => configuration.ports.includes(port))
    ));
    const previousState = tile.state === 'open' ? 'open' : 'closed';
    const selected = matches.find((configuration) => configuration.state === previousState)
      || matches.find((configuration) => configuration.state === 'closed')
      || matches[0];
    if (!selected) return null;
    locks.push({ q: hex.q, r: hex.r, state: selected.state, previousState });
  }
  return locks;
}

function isFree(tile) {
  return tile.trackState === 'free';
}

function nextRouteId(activeRoutes) {
  let number = activeRoutes.length + 1;
  const ids = new Set(activeRoutes.map((route) => route.id));
  while (ids.has(`route-${number}`)) number += 1;
  return `route-${number}`;
}

function failure(reason) {
  return { ok: false, reason };
}

export function findInterlockingRoute(layout, startSignal, destinationSignal, pieces) {
  const tiles = layout.tiles || [];
  const activeRoutes = layout.activeRoutes || [];
  const byCoordinate = new Map(tiles.map((tile) => [keyOf(tile), tile]));
  const startKey = keyOf(startSignal);
  const destinationKey = keyOf(destinationSignal);
  const start = byCoordinate.get(startKey);
  const destination = byCoordinate.get(destinationKey);
  if (!start || !destination
    || !inBounds(layout, startSignal.q, startSignal.r)
    || !inBounds(layout, destinationSignal.q, destinationSignal.r)
    || !DIRECTIONS.includes(startSignal.direction) || !DIRECTIONS.includes(destinationSignal.direction)) {
    return failure('No valid path between signals');
  }

  const occupiedByRoute = new Set();
  for (const route of activeRoutes) {
    for (const hex of route.reservedHexes || (route.pathHexes || []).slice(0, -1)) occupiedByRoute.add(keyOf(hex));
  }
  let conflict = null;
  let blockedBySignal = false;
  const noteConflict = (tile) => {
    if (!isFree(tile) || occupiedByRoute.has(keyOf(tile))) conflict = 'Track already reserved/occupied';
    else if (tile.lockedByRouteId && tile.tileId === 'switch') conflict = 'Switch already locked';
  };
  noteConflict(start);
  noteConflict(destination);
  if (conflict) return failure(conflict);

  const initial = {
    key: startKey,
    inDir: null,
    path: [hexOf(startKey)],
    pathKeys: new Set([startKey]),
  };
  const queue = [initial];
  const visited = new Set();

  while (queue.length > 0) {
    const node = queue.shift();
    const visitKey = `${node.key}|${node.inDir}`;
    if (visited.has(visitKey)) continue;
    visited.add(visitKey);
    const current = byCoordinate.get(node.key);
    const configurations = configurationsFor(current);

    if (node.inDir !== null && node.key === destinationKey) {
      const canReach = node.inDir === destinationSignal.direction
        && configurations.some((configuration) => configuration.ports.includes(opposite(node.inDir)));
      if (canReach) {
        const lockedSwitches = lockedSwitchesForPath(tiles, node.path, startSignal.direction);
        if (lockedSwitches) {
          return {
            ok: true,
            route: {
              id: nextRouteId(activeRoutes),
              startHex: hexOf(startKey),
              startDir: startSignal.direction,
              destHex: hexOf(destinationKey),
              destDir: destinationSignal.direction,
              pathHexes: node.path,
              reservedHexes: node.path.slice(0, -1),
              lockedSwitches,
            },
          };
        }
      }
      continue;
    }

    const exitSet = new Set();
    if (node.inDir === null) {
      if (configurations.some((configuration) => configuration.ports.includes(startSignal.direction))) {
        exitSet.add(startSignal.direction);
      }
    } else {
      const entryPort = opposite(node.inDir);
      for (const configuration of configurations) {
        if (!configuration.ports.includes(entryPort)) continue;
        for (const port of configuration.ports) {
          if (port !== entryPort) exitSet.add(port);
        }
      }
    }
    const exits = [...exitSet];

    for (const direction of [...exits].sort((a, b) => DIRECTIONS.indexOf(a) - DIRECTIONS.indexOf(b))) {
      const delta = DELTAS[direction];
      if (!delta) continue;
      const q = current.q + delta.q;
      const r = current.r + delta.r;
      if (!inBounds(layout, q, r)) continue;
      const neighborKey = `${q},${r}`;
      if (node.pathKeys.has(neighborKey)) continue;
      const neighbor = byCoordinate.get(neighborKey);
      if (!neighbor) continue;
      const hasForwardSignal = (neighbor.signals || []).some((signal) => signal.direction === direction);
      if (hasForwardSignal && neighborKey !== destinationKey) {
        blockedBySignal = true;
        continue;
      }
      noteConflict(neighbor);
      if (!isFree(neighbor) || neighbor.lockedByRouteId || occupiedByRoute.has(neighborKey)) continue;
      const visit = `${neighborKey}|${direction}`;
      if (visited.has(visit)) continue;
      queue.push({
        key: neighborKey,
        inDir: direction,
        path: [...node.path, { q, r }],
        pathKeys: new Set([...node.pathKeys, neighborKey]),
      });
    }
  }

  return failure(blockedBySignal ? DIRECT_NEXT_ERROR : (conflict || 'No valid path between signals'));
}

function withSignalAspect(tile, direction, aspect) {
  const signals = tile.signals;
  if (signals === undefined || signals === null) {
    return { ...tile, signals: [{ direction, aspect }] };
  }
  if (Array.isArray(signals)) {
    let found = false;
    const next = signals.map((signal) => {
      if (!signal || typeof signal !== 'object') return signal;
      const signalDirection = signal.direction ?? signal.dir;
      if (Number(signalDirection) !== direction) return signal;
      found = true;
      return { ...signal, aspect };
    });
    if (!found) next.push({ direction, aspect });
    return { ...tile, signals: next };
  }
  if (typeof signals === 'object') {
    if (signals.direction !== undefined || signals.dir !== undefined) {
      return { ...tile, signals: { ...signals, aspect } };
    }
    const next = { ...signals };
    const existing = next[direction];
    if (typeof existing === 'string') next[direction] = aspect;
    else next[direction] = { ...(existing || {}), aspect };
    return { ...tile, signals: next };
  }
  return tile;
}

function lockError(reason) {
  const error = new Error(reason);
  error.reason = reason;
  return error;
}

export function lockRoute(layout, route) {
  const tiles = layout.tiles || [];
  const activeRoutes = layout.activeRoutes || [];
  if (!route || !Array.isArray(route.pathHexes) || route.pathHexes.length === 0) {
    throw lockError('No valid path between signals');
  }
  const pathHexes = route.pathHexes.map((hex) => ({ q: hex.q, r: hex.r }));
  const pathKeys = pathHexes.map(keyOf);
  const pathSet = new Set(pathKeys);
  const reservedHexes = (route.reservedHexes || pathHexes.slice(0, -1)).map((hex) => ({ q: hex.q, r: hex.r }));
  const reservedKeys = reservedHexes.map(keyOf);
  const reservedSet = new Set(reservedKeys);
  if (pathSet.size !== pathKeys.length) throw lockError('No valid path between signals');

  const routeOccupancy = new Set();
  for (const active of activeRoutes) {
    for (const hex of active.pathHexes || []) routeOccupancy.add(keyOf(hex));
  }
  if (pathHexes.some((hex) => routeOccupancy.has(keyOf(hex)))) {
    throw lockError('Track already reserved/occupied');
  }

  const byCoordinate = new Map(tiles.map((tile) => [keyOf(tile), tile]));
  for (const key of pathKeys) {
    const tile = byCoordinate.get(key);
    if (!tile) throw lockError('Route contains missing track');
    if (!isFree(tile)) throw lockError('Track already reserved/occupied');
    if (tile.tileId === 'switch' && tile.lockedByRouteId) throw lockError('Switch already locked');
  }

  const lockedSwitches = lockedSwitchesForPath(tiles, pathHexes, route.startDir);
  if (!lockedSwitches) throw lockError('No valid path between signals');
  const id = route.id && !activeRoutes.some((active) => active.id === route.id)
    ? route.id
    : nextRouteId(activeRoutes);
  const lockByCoordinate = new Map(lockedSwitches.map((lock) => [`${lock.q},${lock.r}`, lock]));
  const startKey = keyOf(route.startHex || pathHexes[0]);
  const lockedRoute = { ...route, id, pathHexes, reservedHexes, lockedSwitches };
  const nextTiles = tiles.map((tile) => {
    const key = keyOf(tile);
    if (!reservedSet.has(key)) {
      if (key === startKey) return withSignalAspect(tile, route.startDir, 'green');
      return tile;
    }
    let next = { ...tile, trackState: 'reserved' };
    const lock = lockByCoordinate.get(key);
    if (lock) {
      next.state = lock.state;
      next.lockedByRouteId = id;
    }
    if (key === startKey) next = withSignalAspect(next, route.startDir, 'green');
    return next;
  });

  return { ...layout, tiles: nextTiles, activeRoutes: [...activeRoutes, lockedRoute] };
}

export function cancelRoute(layout, routeOrId) {
  const activeRoutes = layout.activeRoutes || [];
  const id = routeOrId && typeof routeOrId === 'object' ? routeOrId.id : routeOrId;
  const route = activeRoutes.find((active) => active.id === id);
  if (!route) {
    return { ...layout, tiles: [...(layout.tiles || [])], activeRoutes: [...activeRoutes] };
  }
  const remainingRoutes = activeRoutes.filter((active) => active.id !== id);
  const remainingKeys = new Set();
  for (const active of remainingRoutes) {
    for (const hex of active.pathHexes || []) remainingKeys.add(keyOf(hex));
  }
  const canceledKeys = new Set();
  for (const hex of [...(route.pathHexes || []), ...(route.lockedSwitches || [])]) canceledKeys.add(keyOf(hex));
  const locks = new Map((route.lockedSwitches || []).map((lock) => [keyOf(lock), lock]));
  const startKey = keyOf(route.startHex);
  const nextTiles = (layout.tiles || []).map((tile) => {
    const key = keyOf(tile);
    let next = tile;
    if (canceledKeys.has(key) && !remainingKeys.has(key)) {
      next = { ...tile, trackState: 'free' };
      const lock = locks.get(key);
      if (lock && (!next.lockedByRouteId || next.lockedByRouteId === id)) {
        const { lockedByRouteId, ...unlocked } = next;
        next = unlocked;
        if (lock.previousState) next.state = lock.previousState;
      }
    }
    if (key === startKey) next = withSignalAspect(next, route.startDir, 'red');
    return next;
  });
  return { ...layout, tiles: nextTiles, activeRoutes: remainingRoutes };
}

function redSignals(signals) {
  if (Array.isArray(signals)) {
    return signals.map((signal) => (
      signal && typeof signal === 'object' ? { ...signal, aspect: 'red' } : signal
    ));
  }
  if (signals && typeof signals === 'object') {
    if (signals.direction !== undefined || signals.dir !== undefined) {
      return { ...signals, aspect: 'red' };
    }
    return Object.fromEntries(Object.entries(signals).map(([direction, signal]) => {
      if (typeof signal === 'string') return [direction, 'red'];
      if (signal && typeof signal === 'object') return [direction, { ...signal, aspect: 'red' }];
      return [direction, signal];
    }));
  }
  return signals;
}

export function resetInterlocking(layout) {
  const nextTiles = (layout.tiles || []).map((tile) => {
    const { lockedByRouteId, ...withoutLock } = tile;
    const next = { ...withoutLock, trackState: 'free' };
    if (tile.tileId === 'switch') next.state = 'closed';
    if (tile.signals !== undefined) next.signals = redSignals(tile.signals);
    return next;
  });
  return { ...layout, tiles: nextTiles, activeRoutes: [] };
}
