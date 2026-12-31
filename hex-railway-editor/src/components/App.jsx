import { useCallback, useEffect, useReducer, useRef, useState } from 'react';
import HexCanvas, { HEX_SIZE } from './HexCanvas.jsx';
import TrackPalette from './TrackPalette.jsx';
import Toolbar from './Toolbar.jsx';
import { trackPalette } from '../config/trackPalette.js';
import { getLayoutBounds } from '../utils/exporters.js';
import { createHistoryState, historyReducer } from '../utils/history.js';
import { placeTile, removeTile, rotateTile, toggleSwitchState, isSwitchTile, flipTile, cycleTrackState, addSignal, removeSignal } from '../utils/layout.js';
import { buildLayoutSvg, downloadBlob, layoutToJson, parseLayoutJson, svgToPngBlob } from '../utils/exporters.js';
import { findInterlockingRoute, lockRoute, cancelRoute, resetInterlocking } from '../utils/interlocking.js';

const initialLayout = { columns: 20, rows: 15, tiles: [], activeRoutes: [] };
const initialBounds = getLayoutBounds(initialLayout, HEX_SIZE, 30);

export default function App() {
  const [history, dispatch] = useReducer(historyReducer, initialLayout, createHistoryState);
  const layout = history.present;
  const layoutRef = useRef(layout);
  layoutRef.current = layout;
  const [selectedId, setSelectedId] = useState('straight');
  const [brushRotation, setBrushRotation] = useState(0);
  const [brushFlipX, setBrushFlipX] = useState(false);
  const [brushFlipY, setBrushFlipY] = useState(false);
  const [selectedTile, setSelectedTile] = useState(null);
  const [signalDirection, setSignalDirection] = useState(0);
  const [startSignal, setStartSignal] = useState(null);
  const [mode, setMode] = useState('place');
  const [showGrid, setShowGrid] = useState(true);
  const [showCoordinates, setShowCoordinates] = useState(false);
  const [darkMode, setDarkMode] = useState(true);
  const [camera, setCamera] = useState({ ...initialBounds });
  const [hover, setHover] = useState(null);
  const [svgCache, setSvgCache] = useState({});
  const [status, setStatus] = useState('Ready. Pick a track and start building.');
  const [loadError, setLoadError] = useState('');
  const selectedPiece = trackPalette.find((piece) => piece.id === selectedId) || trackPalette[0];

  const commitLayout = useCallback((next) => {
    layoutRef.current = next;
    dispatch({ type: 'commit', state: next });
  }, []);

  const handleSignalClick = useCallback((signal) => {
    const current = layoutRef.current;
    if (!startSignal) {
      setStartSignal(signal);
      setStatus(`Start signal (${signal.q}, ${signal.r}) selected. Choose a destination signal.`);
      return;
    }
    if (startSignal.q === signal.q && startSignal.r === signal.r && startSignal.direction === signal.direction) {
      setStartSignal(null);
      setStatus('Start signal deselected.');
      return;
    }
    const found = findInterlockingRoute(current, startSignal, signal, trackPalette);
    if (!found.ok) {
      setStartSignal(null);
      setStatus(found.reason || 'No valid path between signals');
      return;
    }
    try {
      commitLayout(lockRoute(current, found.route));
      setStartSignal(null);
      setStatus(`Route ${found.route.id} locked and cleared.`);
    } catch (error) {
      setStartSignal(null);
      setStatus(error.message);
    }
  }, [commitLayout, startSignal]);

  const cancelActiveRoute = useCallback(() => {
    const current = layoutRef.current;
    const route = (current.activeRoutes || [])[0];
    if (!route) {
      setStatus('No active route to cancel.');
      return;
    }
    commitLayout(cancelRoute(current, route));
    setStartSignal(null);
    setStatus(`Route ${route.id} canceled.`);
  }, [commitLayout]);

  const resetAllInterlocking = useCallback(() => {
    commitLayout(resetInterlocking(layoutRef.current));
    setStartSignal(null);
    setStatus('All interlocking routes reset.');
  }, [commitLayout]);

  const rotateBrush = useCallback((delta) => {
    setBrushRotation((current) => (current + delta + 360) % 360);
  }, []);

  const flipBrush = useCallback((axis) => {
    if (mode === 'mirror' && selectedTile) {
      const current = layoutRef.current;
      if (!current.tiles.some((tile) => tile.q === selectedTile.q && tile.r === selectedTile.r)) {
        setStatus('Select a placed tile first.');
        return;
      }
      const tiles = flipTile(current.tiles, selectedTile.q, selectedTile.r, axis, trackPalette);
      commitLayout({ ...current, tiles });
      setStatus(`${axis === 'x' ? 'Horizontal' : 'Vertical'} flip applied.`);
      return;
    }
    if (axis === 'x') setBrushFlipX((current) => !current);
    else setBrushFlipY((current) => !current);
  }, [commitLayout, mode, selectedTile]);

  useEffect(() => {
    let alive = true;
    const loadTracks = async () => {
      try {
        const entries = await Promise.all(trackPalette.map(async (piece) => {
          const response = await fetch(piece.svgPath);
          if (!response.ok) throw new Error(`Could not load ${piece.svgPath}`);
          return [piece.id, await response.text()];
        }));
        if (alive) setSvgCache(Object.fromEntries(entries));
      } catch (error) {
        if (alive) setLoadError(error.message);
      }
    };
    loadTracks();
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    const handler = (event) => {
      const tag = event.target?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(tag)) return;
      const key = event.key.toLowerCase();
      if ((event.ctrlKey || event.metaKey) && key === 'z') {
        event.preventDefault();
        dispatch({ type: 'undo' });
      } else if ((event.ctrlKey || event.metaKey) && key === 'y') {
        event.preventDefault();
        dispatch({ type: 'redo' });
      } else if (!event.ctrlKey && !event.metaKey && key === 'r') {
        event.preventDefault();
        if (mode === 'signal') {
          setSignalDirection((current) => (current + (event.shiftKey ? -60 : 60) + 360) % 360);
        } else {
          rotateBrush(event.shiftKey ? -60 : 60);
        }
      } else if (!event.ctrlKey && !event.metaKey && key === 't') {
        event.preventDefault();
        setMode('toggle');
      } else if (!event.ctrlKey && !event.metaKey && key === 'h') {
        event.preventDefault();
        flipBrush('x');
      } else if (!event.ctrlKey && !event.metaKey && key === 'v') {
        event.preventDefault();
        flipBrush('y');
      } else if (!event.ctrlKey && !event.metaKey && key === 's') {
        event.preventDefault();
        setMode('trackState');
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [flipBrush, rotateBrush, mode]);

  useEffect(() => {
    window.__appDebug = {
      get layout() { return layoutRef.current; },
      get mode() { return mode; },
      get selectedId() { return selectedId; },
      get brushRotation() { return brushRotation; },
      get brushFlipX() { return brushFlipX; },
      get brushFlipY() { return brushFlipY; },
      get signalDirection() { return signalDirection; },
      get startSignal() { return startSignal; },
      get camera() { return camera; },
      get tileCount() { return layoutRef.current.tiles.length; },
    };
  }, [layout, mode, selectedId, brushRotation, brushFlipX, brushFlipY, signalDirection, startSignal, camera]);

  const applyAt = useCallback((q, r, forcedMode) => {
    const current = layoutRef.current;
    const activeMode = forcedMode || mode;
    let tiles = current.tiles;
    if (activeMode !== 'mirror') setSelectedTile(null);
    if (activeMode === 'mirror') {
      if (!current.tiles.some((tile) => tile.q === q && tile.r === r)) return;
      setSelectedTile({ q, r });
      setStatus(`Selected tile (${q}, ${r}). Use Flip Horizontal or Flip Vertical.`);
      return;
    }
    if (activeMode === 'place') {
      if (!selectedPiece) return;
      tiles = placeTile(tiles, { q, r, tileId: selectedPiece.id, rotation: brushRotation, flipX: brushFlipX, flipY: brushFlipY });
    } else if (activeMode === 'signal') {
      const tile = current.tiles.find((item) => item.q === q && item.r === r);
      if (!tile) {
        setStatus('Place a track tile first.');
        return;
      }
      const signals = tile.signals || [];
      if (signals.some((signal) => signal.direction === signalDirection)) {
        setStatus('Signal already exists in this direction.');
        return;
      }
      if (signals.length >= 2) {
        setStatus('A tile can have only two signals.');
        return;
      }
      tiles = addSignal(tiles, q, r, signalDirection, trackPalette);
    } else if (activeMode === 'signal-erase') {
      const tile = current.tiles.find((item) => item.q === q && item.r === r);
      if (!tile || !(tile.signals || []).length) {
        setStatus('No signal on this tile.');
        return;
      }
      tiles = removeSignal(tiles, q, r, signalDirection, trackPalette);
    } else if (activeMode === 'rotate') {
      if (!current.tiles.some((tile) => tile.q === q && tile.r === r)) return;
      tiles = rotateTile(tiles, q, r, 60, trackPalette);
    } else if (activeMode === 'toggle') {
      if (!current.tiles.some((tile) => tile.q === q && tile.r === r && isSwitchTile(tile, trackPalette))) return;
      tiles = toggleSwitchState(tiles, q, r, trackPalette);
    } else if (activeMode === 'trackState') {
      if (!current.tiles.some((tile) => tile.q === q && tile.r === r)) return;
      tiles = cycleTrackState(tiles, q, r, trackPalette);
    } else if (activeMode === 'eraser') {
      if (!current.tiles.some((tile) => tile.q === q && tile.r === r)) return;
      tiles = removeTile(tiles, q, r);
    } else {
      return;
    }
    commitLayout({ ...current, tiles });
  }, [brushFlipX, brushFlipY, brushRotation, commitLayout, mode, selectedPiece, signalDirection]);

  const resetView = useCallback(() => {
    const bounds = getLayoutBounds(layoutRef.current, HEX_SIZE, 30);
    setCamera({ ...bounds });
    setStatus('View reset.');
  }, []);

  const getExportPieces = useCallback(async () => {
    const loaded = { ...svgCache };
    const missing = trackPalette.filter((piece) => !loaded[piece.id]);
    await Promise.all(missing.map(async (piece) => {
      const response = await fetch(piece.svgPath);
      if (!response.ok) throw new Error(`Could not load ${piece.svgPath}`);
      loaded[piece.id] = await response.text();
    }));
    setSvgCache(loaded);
    return trackPalette.map((piece) => ({ ...piece, svg: loaded[piece.id] }));
  }, [svgCache]);

  const exportSvg = useCallback(async () => {
    try {
      setStatus('Preparing clean SVG...');
      const pieces = await getExportPieces();
      const svg = buildLayoutSvg(layoutRef.current, pieces, {
        background: darkMode ? '#0f172a' : '#f8fafc',
        includeGrid: showGrid,
        darkMode,
      });
      downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), 'hex-railway-layout.svg');
      setStatus('SVG exported with embedded track artwork.');
    } catch (error) {
      setStatus(error.message);
    }
  }, [darkMode, getExportPieces, showGrid]);

  const exportPng = useCallback(async () => {
    try {
      setStatus('Rendering PNG at 2× resolution...');
      const pieces = await getExportPieces();
      const svg = buildLayoutSvg(layoutRef.current, pieces, {
        background: darkMode ? '#0f172a' : '#f8fafc',
        includeGrid: showGrid,
        darkMode,
      });
      const png = await svgToPngBlob(svg, 2);
      downloadBlob(png, 'hex-railway-layout.png');
      setStatus('PNG exported at 2× resolution.');
    } catch (error) {
      setStatus(error.message);
    }
  }, [darkMode, getExportPieces, showGrid]);

  const exportJson = useCallback(() => {
    downloadBlob(new Blob([layoutToJson(layoutRef.current)], { type: 'application/json' }), 'hex-railway-layout.json');
    setStatus('JSON layout exported.');
  }, []);

  const importJson = useCallback(async (file) => {
    try {
      const imported = parseLayoutJson(await file.text());
      commitLayout({ ...imported, activeRoutes: [] });
      const bounds = getLayoutBounds(imported, HEX_SIZE, 30);
      setCamera({ ...bounds });
      setStatus(`Imported ${imported.tiles.length} tiles.`);
    } catch (error) {
      setStatus(error.message);
    }
  }, [commitLayout]);

  const applyGrid = useCallback((columns, rows) => {
    if (!Number.isInteger(columns) || !Number.isInteger(rows) || columns < 1 || rows < 1 || columns > 60 || rows > 60) {
      setStatus('Grid size must be between 1 and 60 columns and rows.');
      return;
    }
    const next = { ...layoutRef.current, columns, rows };
    commitLayout(next);
    setCamera({ ...getLayoutBounds(next, HEX_SIZE, 30) });
    setStatus(`Grid changed to ${columns} × ${rows}.`);
  }, [commitLayout]);

  const selectedTileData = selectedTile ? layout.tiles.find((tile) => tile.q === selectedTile.q && tile.r === selectedTile.r) : null;
  const flipXActive = mode === 'mirror' && selectedTileData ? selectedTileData.flipX : brushFlipX;
  const flipYActive = mode === 'mirror' && selectedTileData ? selectedTileData.flipY : brushFlipY;
  const hoveredTile = hover ? layout.tiles.find((tile) => tile.q === hover.q && tile.r === hover.r) : null;
  const hoveredSwitch = hoveredTile && isSwitchTile(hoveredTile, trackPalette) ? hoveredTile : null;
  const displayStatus = hoveredSwitch
    ? `Switch (${hoveredSwitch.q}, ${hoveredSwitch.r}) · rotation ${hoveredSwitch.rotation}° · state ${String(hoveredSwitch.state || 'closed').toUpperCase()}`
    : status;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-4 px-5 py-5">
          <div>
            <p className="text-[11px] font-black uppercase tracking-[0.22em] text-teal-700">Vector track studio</p>
            <h1 className="mt-1 text-2xl font-black tracking-tight text-slate-900 sm:text-3xl">Hex Railway Editor</h1>
            <p className="mt-1 text-sm text-slate-500">Build a pointy-top railway, one hex at a time.</p>
          </div>
          <div className="rounded-full bg-teal-50 px-4 py-2 text-xs font-bold text-teal-800">React + SVG + Tailwind</div>
        </div>
      </header>
      <div className="mx-auto max-w-[1500px] space-y-4 p-4 sm:p-5">
        <Toolbar
          mode={mode} setMode={setMode} brushRotation={brushRotation} onRotateBrush={rotateBrush}
          flipX={flipXActive} flipY={flipYActive} onFlip={flipBrush}
          onUndo={() => dispatch({ type: 'undo' })} onRedo={() => dispatch({ type: 'redo' })}
          canUndo={history.past.length > 0} canRedo={history.future.length > 0}
          showGrid={showGrid} setShowGrid={setShowGrid} showCoordinates={showCoordinates} setShowCoordinates={setShowCoordinates}
          darkMode={darkMode} setDarkMode={setDarkMode} onResetView={resetView}
          onCancelRoute={cancelActiveRoute} onResetInterlocking={resetAllInterlocking}
          onExportJson={exportJson} onImportJson={importJson} onExportSvg={exportSvg} onExportPng={exportPng}
          columns={layout.columns} rows={layout.rows} onApplyGrid={applyGrid}
        />
        <div role="status" data-testid="status" className="rounded-xl border border-teal-100 bg-teal-50 px-4 py-2 text-sm font-semibold text-teal-800">{displayStatus}</div>
        {loadError && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2 text-sm text-amber-800">Preview loading warning: {loadError}. You can still edit; export will retry.</div>}
        <main className="flex flex-col gap-4 lg:flex-row">
          <TrackPalette selectedId={selectedId} onSelect={setSelectedId} />
          <section className="min-w-0 flex-1 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-panel">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
              <div className="flex items-center gap-3">
                <span data-testid="tile-count" className="rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-black text-slate-700">{layout.tiles.length} tiles</span>
                <span className="text-xs font-semibold text-slate-400">{layout.columns} × {layout.rows} grid</span>
              </div>
              <span className="text-xs font-semibold text-slate-400">Scroll to zoom · drag to draw</span>
            </div>
            <div className="h-[560px] min-h-[420px] w-full bg-slate-900">
              <HexCanvas
                layout={layout} pieces={trackPalette} trackSvgs={svgCache} selectedPiece={selectedPiece} brushRotation={brushRotation} signalDirection={signalDirection}
                brushFlipX={brushFlipX} brushFlipY={brushFlipY} startSignal={startSignal} onSignalClick={handleSignalClick}
                mode={mode} showGrid={showGrid} showCoordinates={showCoordinates} darkMode={darkMode}
                camera={camera} hover={hover} onCameraChange={setCamera} onApply={applyAt} onHover={setHover}
              />
            </div>
            <div className="flex flex-wrap gap-x-5 gap-y-1 border-t border-slate-200 px-4 py-3 text-xs leading-relaxed text-slate-500">
              <span><strong className="text-slate-700">Left click / drag:</strong> place or use tool</span>
              <span><strong className="text-slate-700">Right click:</strong> erase</span>
              <span><strong className="text-slate-700">Middle mouse / Space + drag:</strong> pan</span>
              <span><strong className="text-slate-700">T / Alt+click:</strong> toggle switch</span>
              <span><strong className="text-slate-700">H / V:</strong> flip brush or selected tile · <strong className="text-slate-700">S:</strong> cycle track state</span>
              <span><strong className="text-slate-700">Ctrl+Z / Ctrl+Y:</strong> undo / redo</span>
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
