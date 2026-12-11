/**
 * Keeps track of past and future versions of something, to support undo and
 * redo. `State` can be any type. In this app it is a whole tree.
 *
 * All functions return a new history and never change the one passed in.
 */
export type History<State> = {
  past: State[]
  present: State
  future: State[]
}

/** Older versions beyond this many are forgotten, to limit memory use. */
const MAX_UNDO_STEPS = 100

export function createHistory<State>(present: State): History<State> {
  return { past: [], present, future: [] }
}

/** Saves a change that can be undone. Clears anything that could be redone. */
export function recordChange<State>(
  history: History<State>,
  nextState: State,
): History<State> {
  return {
    past: [...history.past, history.present].slice(-MAX_UNDO_STEPS),
    present: nextState,
    future: [],
  }
}

/** Changes the current state without making it an undo step. */
export function replacePresent<State>(
  history: History<State>,
  nextState: State,
): History<State> {
  return { ...history, present: nextState }
}

export function canUndo<State>(history: History<State>): boolean {
  return history.past.length > 0
}

export function canRedo<State>(history: History<State>): boolean {
  return history.future.length > 0
}

/** Goes back one step. Does nothing if there is nothing to undo. */
export function undo<State>(history: History<State>): History<State> {
  if (!canUndo(history)) return history

  const previousState = history.past[history.past.length - 1]
  return {
    past: history.past.slice(0, -1),
    present: previousState,
    future: [history.present, ...history.future],
  }
}

/** Goes forward one step. Does nothing if there is nothing to redo. */
export function redo<State>(history: History<State>): History<State> {
  if (!canRedo(history)) return history

  const [nextState, ...remainingFuture] = history.future
  return {
    past: [...history.past, history.present],
    present: nextState,
    future: remainingFuture,
  }
}
