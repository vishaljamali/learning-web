import { useEffect, useMemo, useRef } from 'react';
import { hexToPixel, offsetToAxial, pixelToHex, pointyVertices } from '../utils/hexMath.js';
import { getLayoutBounds } from '../utils/exporters.js';
import InlineTrack from './InlineTrack.jsx';
import SignalGraphic from './SignalGraphic.jsx';
import { isSwitchTile } from '../utils/layout.js';
import { trackTransform } from '../utils/trackVisuals.js';

export const HEX_SIZE = 46;

export default function HexCanvas({
  layout,
  pieces,
  trackSvgs = {},
  signalDirection = 0,
  startSignal = null,
  onSignalClick,
  selectedPiece,
  brushRotation,
  brushFlipX,
  brushFlipY,
  mode,
  showGrid,
  showCoordinates,
  darkMode,
  camera,
  hover,
  onCameraChange,
  onApply,
  onHover,
}) {
  const svgRef = useRef(null);
  const dragRef = useRef(null);
  const panRef = useRef(null);
  const spaceRef = useRef(false);
  const bounds = useMemo(() => getLayoutBounds(layout, HEX_SIZE, 30), [layout.columns, layout.rows]);
  const vertices = useMemo(() => pointyVertices(HEX_SIZE), []);
  const hexes = useMemo(() => {
    const cells = [];
    for (let row = 0; row < layout.rows; row += 1) {
      for (let col = 0; col < layout.columns; col += 1) {
        const axial = offsetToAxial(col, row);
        cells.push({ ...axial, col, row, center: hexToPixel(axial.q, axial.r, HEX_SIZE) });
      }
    }
    return cells;
  }, [layout.columns, layout.rows]);

  useEffect(() => {
    const down = (event) => {
      if (event.code === 'Space' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(event.target.tagName)) {
        spaceRef.current = true;
        event.preventDefault();
      }
    };
    const up = (event) => {
      if (event.code === 'Space') spaceRef.current = false;
    };
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    return () => {
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
    };
  }, []);

  const clientToSvg = (event) => {
    const svg = svgRef.current;
    const point = svg.createSVGPoint();
    point.x = event.clientX;
    point.y = event.clientY;
    return point.matrixTransform(svg.getScreenCTM().inverse());
  };

  const applyAt = (q, r, forcedMode) => {
    const key = `${q},${r}`;
    if (dragRef.current?.key === key) return;
    if (!hexes.some((cell) => cell.q === q && cell.r === r)) return;
    dragRef.current = { key };
    onApply(q, r, forcedMode);
  };

  const handleCellPointerDown = (event, q, r) => {
    if (event.button === 1 || (event.button === 0 && (spaceRef.current || mode === 'pan'))) {
      event.preventDefault();
      panRef.current = { x: event.clientX, y: event.clientY, camera };
      svgRef.current.setPointerCapture(event.pointerId);
      return;
    }
    if (event.button !== 0) return;
    event.preventDefault();
    if (event.altKey && mode === 'place') {
      onApply(q, r, 'toggle');
      return;
    }
    applyAt(q, r);
  };

  const handlePointerMove = (event) => {
    if (panRef.current) {
      const start = panRef.current;
      const scale = start.camera.width / Math.max(svgRef.current.clientWidth, 1);
      onCameraChange({
        ...start.camera,
        x: start.camera.x - (event.clientX - start.x) * scale,
        y: start.camera.y - (event.clientY - start.y) * scale,
      });
      return;
    }
    if (!dragRef.current) return;
    const point = clientToSvg(event);
    const axial = pixelToHex(point.x, point.y, HEX_SIZE);
    applyAt(axial.q, axial.r);
  };

  const stopInteraction = () => {
    dragRef.current = null;
    panRef.current = null;
  };

  useEffect(() => {
    const svg = svgRef.current;
    const wheel = (event) => {
      event.preventDefault();
      const point = clientToSvg(event);
      const factor = event.deltaY > 0 ? 1.12 : 0.89;
      const width = Math.min(bounds.width * 4, Math.max(bounds.width * 0.25, camera.width * factor));
      const ratio = width / camera.width;
      onCameraChange({
        x: point.x - (point.x - camera.x) * ratio,
        y: point.y - (point.y - camera.y) * ratio,
        width,
        height: camera.height * ratio,
      });
    };
    svg.addEventListener('wheel', wheel, { passive: false });
    return () => svg.removeEventListener('wheel', wheel);
  }, [camera, bounds, onCameraChange]);

  const background = darkMode ? '#0f172a' : '#f8fafc';
  const gridStroke = darkMode ? '#334155' : '#cbd5e1';
  const hoverCenter = hover ? hexToPixel(hover.q, hover.r, HEX_SIZE) : null;

  return (
    <svg
      ref={svgRef}
      data-testid="hex-canvas"
      className={`h-full w-full touch-none select-none ${mode === 'pan' ? 'cursor-grab' : 'cursor-crosshair'}`}
      viewBox={`${camera.x} ${camera.y} ${camera.width} ${camera.height}`}
      preserveAspectRatio="xMidYMid meet"
      onPointerMove={handlePointerMove}
      onPointerUp={stopInteraction}
      onPointerCancel={stopInteraction}
      onPointerLeave={() => { if (!dragRef.current) onHover(null); }}
      onContextMenu={(event) => event.preventDefault()}
    >
      <rect x={bounds.x} y={bounds.y} width={bounds.width} height={bounds.height} fill={background} />
      {hexes.map((cell) => {
        const points = vertices.map((vertex) => `${cell.center.x + vertex.x},${cell.center.y + vertex.y}`).join(' ');
        return (
          <polygon
            key={`${cell.q},${cell.r}`}
            data-hex={`${cell.q},${cell.r}`}
            data-q={cell.q}
            data-r={cell.r}
            points={points}
            fill={darkMode ? '#111c2e' : '#ffffff'}
            stroke={showGrid ? gridStroke : 'transparent'}
            strokeWidth="1.2"
            onPointerDown={(event) => handleCellPointerDown(event, cell.q, cell.r)}
            onPointerUp={stopInteraction}
            onPointerCancel={stopInteraction}
            onPointerEnter={() => onHover({ q: cell.q, r: cell.r })}
            onContextMenu={(event) => {
              event.preventDefault();
              onApply(cell.q, cell.r, mode === 'signal' ? 'signal-erase' : 'eraser');
            }}
          />
        );
      })}
      {layout.tiles.map((tile) => {
        const piece = pieces.find((item) => item.id === tile.tileId);
        if (!piece) return null;
        const center = hexToPixel(tile.q, tile.r, HEX_SIZE);
        const transform = trackTransform({ cx: center.x, cy: center.y, size: HEX_SIZE, rotation: tile.rotation, flipX: tile.flipX, flipY: tile.flipY });
        const switchTile = isSwitchTile(tile, pieces);
        const trackState = tile.trackState || 'free';
        const switchState = tile.state || 'closed';
        return (
          <g
            key={`${tile.q},${tile.r}`}
            data-tile={`${tile.q},${tile.r}`}
            data-track-state={trackState}
            data-switch-state={switchTile ? switchState : undefined}
            pointerEvents="none"
            transform={transform}
          >
            <InlineTrack
              piece={piece}
              svg={trackSvgs[piece.id]}
              trackState={trackState}
              switchState={switchState}
              isSwitch={switchTile}
              darkMode={darkMode}
              size={HEX_SIZE}
            />
          </g>
        );
      })}
      {layout.tiles.flatMap((tile) => {
        const center = hexToPixel(tile.q, tile.r, HEX_SIZE);
        return (tile.signals || []).map((signal) => (
          <SignalGraphic
            key={`signal-${tile.q},${tile.r}-${signal.direction}`}
            signal={{ ...signal, q: tile.q, r: tile.r }}
            cx={center.x}
            cy={center.y}
            selected={startSignal?.q === tile.q && startSignal?.r === tile.r && startSignal?.direction === signal.direction}
            onSelect={onSignalClick}
          />
        ));
      })}
      {mode === 'signal' && hoverCenter && layout.tiles.some((tile) => tile.q === hover.q && tile.r === hover.r) && (
        <g opacity="0.45">
          <SignalGraphic
            ghost
            signal={{ direction: signalDirection, aspect: 'red', q: hover.q, r: hover.r }}
            cx={hoverCenter.x}
            cy={hoverCenter.y}
          />
        </g>
      )}
      {showCoordinates && hexes.map((cell) => (
        <text key={`label-${cell.q},${cell.r}`} x={cell.center.x} y={cell.center.y + 4} textAnchor="middle" fontSize="10" fill={darkMode ? '#94a3b8' : '#64748b'} pointerEvents="none">({cell.q}, {cell.r})</text>
      ))}
      {mode === 'place' && selectedPiece && hoverCenter && (
        <g
          transform={trackTransform({ cx: hoverCenter.x, cy: hoverCenter.y, size: HEX_SIZE, rotation: brushRotation, flipX: brushFlipX, flipY: brushFlipY })}
          opacity="0.45"
          pointerEvents="none"
        >
          <InlineTrack
            piece={selectedPiece}
            svg={trackSvgs[selectedPiece.id]}
            trackState="free"
            switchState="closed"
            isSwitch={selectedPiece.isSwitch}
            darkMode={darkMode}
            size={HEX_SIZE}
          />
        </g>
      )}
    </svg>
  );
}
