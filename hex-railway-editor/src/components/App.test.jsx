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
    expect(document.querySelector('[data-switch-indicator="closed"]')).toBeInTheDocument();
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
    expect(document.querySelector('[data-switch-indicator="open"]')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^undo$/i }));
    expect(document.querySelector('[data-switch-indicator="closed"]')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^redo$/i }));
    expect(document.querySelector('[data-switch-indicator="open"]')).toBeInTheDocument();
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
    expect(document.querySelector('[data-switch-indicator="open"]')).toBeInTheDocument();
  });

  it('rotates the active brush with the R key', () => {
    render(<App />);
    fireEvent.keyDown(window, { key: 'r' });
    expect(screen.getByTestId('brush-rotation')).toHaveTextContent('60°');
  });
});
