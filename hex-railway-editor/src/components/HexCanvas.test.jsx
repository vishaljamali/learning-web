import { describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import HexCanvas from './HexCanvas.jsx';

const piece = { id: 'straight', name: 'Straight', svgPath: 'tracks/straight.svg' };

describe('HexCanvas track visuals', () => {
  it('renders mirror transforms and occupancy badges', () => {
    const { container } = render(
      <HexCanvas
        layout={{ columns: 2, rows: 2, tiles: [{ q: 0, r: 0, tileId: 'straight', rotation: 0, flipX: true, flipY: false, trackState: 'reserved' }] }}
        pieces={[piece]}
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
    expect(container.querySelector('[data-tile="0,0"]').getAttribute('transform')).toContain('scale(-1 1)');
    expect(container.querySelector('[data-track-state="reserved"]')).toBeInTheDocument();
  });
});
