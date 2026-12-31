import { describe, expect, it } from 'vitest';
import { normalizeSignals } from './signals.js';

describe('signal data', () => {
  it('keeps valid unique directions up to two signals', () => {
    const signals = normalizeSignals([
      { direction: 0, aspect: 'green' },
      { direction: 0, aspect: 'red' },
      { direction: 60 },
      { direction: 90 },
      { direction: 120 },
    ]);
    expect(signals).toEqual([
      { direction: 0, aspect: 'green' },
      { direction: 60, aspect: 'red' },
    ]);
  });

  it('resets every signal aspect to red when requested', () => {
    expect(normalizeSignals([{ direction: 180, aspect: 'green' }], true)).toEqual([{ direction: 180, aspect: 'red' }]);
  });
});
