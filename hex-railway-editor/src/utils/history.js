export function createHistoryState(present) {
  return { past: [], present, future: [] };
}

export function historyReducer(state, action) {
  if (action.type === 'commit') {
    return {
      past: [...state.past, state.present],
      present: action.state,
      future: [],
    };
  }
  if (action.type === 'undo' && state.past.length > 0) {
    const previous = state.past[state.past.length - 1];
    return {
      past: state.past.slice(0, -1),
      present: previous,
      future: [state.present, ...state.future],
    };
  }
  if (action.type === 'redo' && state.future.length > 0) {
    const [next, ...remaining] = state.future;
    return {
      past: [...state.past, state.present],
      present: next,
      future: remaining,
    };
  }
  return state;
}
