import { describe, expect, it } from 'vitest';
import { signalSvg } from './signalVisuals.js';

function documentFor(svg) {
  return new DOMParser().parseFromString(svg, 'image/svg+xml');
}

describe('signal graphics', () => {
  it('places the pushbutton backward and the mast on the right-hand side', () => {
    const document = documentFor(signalSvg({ direction: 0, aspect: 'red' }, 100, 200));
    const group = document.querySelector('g[data-signal]');
    expect(group.getAttribute('transform')).toBe('translate(100 200) rotate(0)');
    const button = document.querySelector('[data-signal-pushbutton]');
    expect(button.getAttribute('cx')).toBe('-26');
    expect(button.getAttribute('cy')).toBe('0');
    expect(document.querySelector('[data-signal-mast]')).not.toBeNull();
    expect(document.querySelector('text')).toBeNull();
  });

  it('rotates opposing signals and shows the correct two aspects', () => {
    const redDocument = documentFor(signalSvg({ direction: 180, aspect: 'red' }, 100, 200));
    expect(redDocument.querySelector('g[data-signal]').getAttribute('transform')).toBe('translate(100 200) rotate(180)');
    expect(redDocument.querySelector('[data-lens="red"]').getAttribute('fill')).toBe('#ef4444');
    expect(redDocument.querySelector('[data-lens="green"]').getAttribute('fill')).toBe('#052e16');
    const greenDocument = documentFor(signalSvg({ direction: 0, aspect: 'green' }, 100, 200));
    expect(greenDocument.querySelector('[data-lens="red"]').getAttribute('fill')).toBe('#450a0a');
    expect(greenDocument.querySelector('[data-lens="green"]').getAttribute('fill')).toBe('#22c55e');
  });
});
