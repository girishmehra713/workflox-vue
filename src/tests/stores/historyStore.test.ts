import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useHistoryStore } from '@/stores/historyStore'
import type { WorkflowSnapshot } from '@/types/history'

function makeSnapshot(label: string): WorkflowSnapshot {
  return {
    nodes: [{ id: label, type: 'trigger-manual', position: { x: 0, y: 0 }, data: { label, nodeType: 'trigger-manual', config: {} } }],
    edges: [],
  }
}

describe('historyStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts empty', () => {
    const store = useHistoryStore()
    expect(store.canUndo).toBe(false)
    expect(store.canRedo).toBe(false)
  })

  it('push enables undo', () => {
    const store = useHistoryStore()
    store.pushSnapshot(makeSnapshot('A'))
    expect(store.canUndo).toBe(true)
    expect(store.canRedo).toBe(false)
  })

  it('undo returns previous snapshot', () => {
    const store = useHistoryStore()
    const snapA = makeSnapshot('A')
    const snapB = makeSnapshot('B')
    store.pushSnapshot(snapA)
    const result = store.undo(snapB)
    expect(result).not.toBeNull()
    expect(result!.nodes[0].id).toBe('A')
  })

  it('undo enables redo', () => {
    const store = useHistoryStore()
    store.pushSnapshot(makeSnapshot('A'))
    store.undo(makeSnapshot('B'))
    expect(store.canRedo).toBe(true)
  })

  it('redo returns next snapshot', () => {
    const store = useHistoryStore()
    store.pushSnapshot(makeSnapshot('A'))
    store.undo(makeSnapshot('B'))
    const result = store.redo(makeSnapshot('A'))
    expect(result).not.toBeNull()
    expect(result!.nodes[0].id).toBe('B')
  })

  it('push clears redo stack', () => {
    const store = useHistoryStore()
    store.pushSnapshot(makeSnapshot('A'))
    store.undo(makeSnapshot('B'))
    expect(store.canRedo).toBe(true)
    store.pushSnapshot(makeSnapshot('C'))
    expect(store.canRedo).toBe(false)
  })

  it('caps at 50 entries', () => {
    const store = useHistoryStore()
    for (let i = 0; i < 60; i++) {
      store.pushSnapshot(makeSnapshot(`snap-${i}`))
    }
    expect(store.undoStack.length).toBeLessThanOrEqual(50)
  })

  it('clear empties stacks', () => {
    const store = useHistoryStore()
    store.pushSnapshot(makeSnapshot('A'))
    store.clear()
    expect(store.canUndo).toBe(false)
    expect(store.canRedo).toBe(false)
  })
})
