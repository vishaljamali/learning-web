import { describe, expect, it } from 'vitest';
import { createHistoryState, historyReducer } from './history.js';

describe('layout history', () => {
  it('commits states and undoes them in order', () => {
    let state = createHistoryState({ tiles: [] });
    state = historyReducer(state, { type: 'commit', state: { tiles: ['a'] } });
    state = historyReducer(state, { type: 'commit', state: { tiles: ['a', 'b'] } });
    expect(state.present.tiles).toEqual(['a', 'b']);
    state = historyReducer(state, { type: 'undo' });
    expect(state.present.tiles).toEqual(['a']);
    state = historyReducer(state, { type: 'undo' });
    expect(state.present.tiles).toEqual([]);
    expect(state.past).toHaveLength(0);
  });

  it('redoes after undo and clears redo after a new action', () => {
    let state = createHistoryState('one');
    state = historyReducer(state, { type: 'commit', state: 'two' });
    state = historyReducer(state, { type: 'undo' });
    state = historyReducer(state, { type: 'redo' });
    expect(state.present).toBe('two');
    state = historyReducer(state, { type: 'undo' });
    state = historyReducer(state, { type: 'commit', state: 'three' });
    expect(state.future).toHaveLength(0);
    expect(state.present).toBe('three');
  });

  it('does nothing when undo or redo has no available state', () => {
    const initial = createHistoryState('same');
    expect(historyReducer(initial, { type: 'undo' })).toBe(initial);
    expect(historyReducer(initial, { type: 'redo' })).toBe(initial);
  });
});
