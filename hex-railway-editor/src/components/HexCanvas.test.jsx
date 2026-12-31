import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import HexCanvas from './HexCanvas.jsx';

const piece = { id: 'straight', name: 'Straight', svgPath: 'tracks/straight.svg' };
const trackSvgs = {
  straight: '<svg viewBox="0 0 173.205 200"><path d="M0 100H173.205" stroke="#ffffff"/></svg>',
};

describe('HexCanvas track visuals', () => {
  it('renders mirror transforms and occupancy colors without text badges', () => {
    const { container } = render(
      <HexCanvas
        layout={{ columns: 2, rows: 2, tiles: [{ q: 0, r: 0, tileId: 'straight', rotation: 0, flipX: true, flipY: false, trackState: 'reserved' }] }}
        pieces={[piece]}
        trackSvgs={trackSvgs}
        selectedPiece={piece}
        brushRotation={0}
        brushFlipX={false}
        brushFlipY={false}
        mode="place"
        showGrid
        showCoordinates={false}
        darkMode
        camera={{ x: -200, y: -200, width: 800, height: 600 }}
        hover={null}
        onCameraChange={vi.fn()}
        onApply={vi.fn()}
        onHover={vi.fn()}
      />,
    );
    const tile = container.querySelector('[data-tile="0,0"]');
    expect(tile.getAttribute('transform')).toContain('scale(-1 1)');
    expect(tile.getAttribute('data-track-state')).toBe('reserved');
    expect(tile.querySelector('path').getAttribute('stroke')).toBe('#facc15');
    expect(tile.querySelector('text')).toBeNull();
  });

  it('renders signals and a Main Signal ghost preview', () => {
    const { container } = render(
      <HexCanvas
        layout={{ columns: 2, rows: 2, tiles: [{ q: 0, r: 0, tileId: 'straight', rotation: 0, signals: [{ direction: 0, aspect: 'red' }, { direction: 180, aspect: 'green' }] }] }}
        pieces={[piece]}
        trackSvgs={trackSvgs}
        selectedPiece={piece}
        brushRotation={0}
        brushFlipX={false}
        brushFlipY={false}
        signalDirection={60}
        startSignal={null}
        mode="signal"
        showGrid
        showCoordinates={false}
        darkMode
        camera={{ x: -200, y: -200, width: 800, height: 600 }}
        hover={{ q: 0, r: 0 }}
        onCameraChange={vi.fn()}
        onApply={vi.fn()}
        onHover={vi.fn()}
        onSignalClick={vi.fn()}
      />,
    );
    expect(container.querySelectorAll('[data-signal]').length).toBeGreaterThanOrEqual(3);
    expect(container.querySelector('[data-signal-hitbox]')).not.toBeNull();
    expect(container.querySelector('g[opacity="0.45"] [data-signal]')).not.toBeNull();
    expect(container.querySelector('g[opacity="0.45"] [data-signal-mast]').getAttribute('d')).toBe('M -24 26 H 18');
    expect(container.querySelector('[data-tile] text')).toBeNull();
  });
});
