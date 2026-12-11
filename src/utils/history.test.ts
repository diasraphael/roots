import { describe, expect, it } from 'vitest'
import {
  canRedo,
  canUndo,
  createHistory,
  recordChange,
  redo,
  replacePresent,
  undo,
} from '@/utils/history'

describe('history', () => {
  it('starts with nothing to undo or redo', () => {
    const history = createHistory('a')
    expect(history.present).toBe('a')
    expect(canUndo(history)).toBe(false)
    expect(canRedo(history)).toBe(false)
  })

  it('undoes and redoes a change', () => {
    let history = recordChange(createHistory('a'), 'b')
    expect(history.present).toBe('b')

    history = undo(history)
    expect(history.present).toBe('a')
    expect(canRedo(history)).toBe(true)

    history = redo(history)
    expect(history.present).toBe('b')
  })

  it('clears redo steps when a new change is made after undo', () => {
    let history = recordChange(recordChange(createHistory('a'), 'b'), 'c')
    history = undo(history)
    history = recordChange(history, 'd')

    expect(history.present).toBe('d')
    expect(canRedo(history)).toBe(false)
  })

  it('does nothing when there is nothing to undo or redo', () => {
    const history = createHistory('a')
    expect(undo(history)).toBe(history)
    expect(redo(history)).toBe(history)
  })

  it('replacePresent changes the state without adding an undo step', () => {
    const history = replacePresent(createHistory('a'), 'b')
    expect(history.present).toBe('b')
    expect(canUndo(history)).toBe(false)
  })

  it('forgets the oldest steps after 100 changes', () => {
    let history = createHistory(0)
    for (let number = 1; number <= 150; number++) {
      history = recordChange(history, number)
    }

    expect(history.past).toHaveLength(100)
    expect(history.past[0]).toBe(50)
  })
})
