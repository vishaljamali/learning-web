import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import App from './App.jsx';

describe('railway editor', () => {
  beforeEach(() => {
    global.fetch = vi.fn(() => new Promise(() => {}));
  });

  it('places a track on a hex and undoes the placement', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: /hex railway editor/i })).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /track|curve|switch/i }).length).toBeGreaterThanOrEqual(4);
    const cell = document.querySelector('[data-hex="0,0"]');
    expect(cell).toBeInTheDocument();
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    expect(screen.getByTestId('tile-count')).toHaveTextContent('1');
    expect(document.querySelector('[data-tile]').getAttribute('pointer-events')).toBe('none');
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(screen.getByTestId('tile-count')).toHaveTextContent('0');
  });

  it('shows a closed route indicator on a placed switch', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('palette-switch'));
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('closed');
  });

  it('erases a placed track with a right-click', () => {
    render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    expect(screen.getByTestId('tile-count')).toHaveTextContent('1');
    fireEvent(cell, new MouseEvent('contextmenu', { bubbles: true, button: 2 }));
    expect(screen.getByTestId('tile-count')).toHaveTextContent('0');
  });

  it('toggles a switch with the T tool and records undo and redo', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('palette-switch'));
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    fireEvent.keyDown(window, { key: 't' });
    expect(screen.getByRole('button', { name: 'Toggle Switch' })).toBeInTheDocument();
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('open');
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('closed');
    fireEvent.click(screen.getByRole('button', { name: /^redo$/i }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('open');
  });

  it('supports Alt+click and shows switch details on hover', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('palette-switch'));
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerover', { bubbles: true }));
    expect(screen.getByTestId('status')).toHaveTextContent('CLOSED');
    expect(screen.getByTestId('status')).toHaveTextContent('(0, 0)');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0, altKey: true }));
    expect(document.querySelector('[data-tile="0,0"]').getAttribute('data-switch-state')).toBe('open');
  });

  it('flips the active brush and updates the ghost preview with H and V', () => {
    const { container } = render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerover', { bubbles: true }));
    const horizontal = screen.getByRole('button', { name: /flip horizontal/i });
    fireEvent.click(horizontal);
    expect(horizontal).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('g[opacity="0.45"]').getAttribute('transform')).toContain('scale(-1 1)');
    fireEvent.keyDown(window, { key: 'v' });
    expect(screen.getByRole('button', { name: /flip vertical/i })).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('g[opacity="0.45"]').getAttribute('transform')).toContain('scale(-1 -1)');
  });

  it('mirrors a placed tile in Mirror mode and records undo and redo', () => {
    const { container } = render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    fireEvent.click(screen.getByRole('button', { name: 'Mirror' }));
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    fireEvent.click(screen.getByRole('button', { name: /flip horizontal/i }));
    expect(window.__appDebug.layout.tiles[0].flipX).toBe(true);
    expect(container.querySelector('[data-tile="0,0"]').getAttribute('transform')).toContain('scale(-1 1)');
    fireEvent.click(screen.getByRole('button', { name: /flip vertical/i }));
    expect(window.__appDebug.layout.tiles[0].flipY).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(window.__appDebug.layout.tiles[0].flipY).toBe(false);
    fireEvent.click(screen.getByRole('button', { name: /^redo$/i }));
    expect(window.__appDebug.layout.tiles[0].flipY).toBe(true);
  });

  it('cycles track occupancy with the S tool and records undo and redo', () => {
    render(<App />);
    const cell = document.querySelector('[data-hex="0,0"]');
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    fireEvent.keyDown(window, { key: 's' });
    expect(screen.getByRole('button', { name: 'Track State' })).toBeInTheDocument();
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    expect(window.__appDebug.layout.tiles[0].trackState).toBe('reserved');
    expect(document.querySelector('[data-track-state="reserved"]')).toBeInTheDocument();
    fireEvent(cell, new MouseEvent('pointerdown', { bubbles: true, button: 0 }));
    fireEvent(cell, new MouseEvent('pointerup', { bubbles: true, button: 0 }));
    expect(window.__appDebug.layout.tiles[0].trackState).toBe('occupied');
    expect(document.querySelector('[data-track-state="occupied"]')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(window.__appDebug.layout.tiles[0].trackState).toBe('reserved');
    fireEvent.click(screen.getByRole('button', { name: /^redo$/i }));
    expect(window.__appDebug.layout.tiles[0].trackState).toBe('occupied');
  });

  it('rotates the active brush with the R key', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByTestId('brush-rotation')).toHaveTextContent('60°');
  });
});
