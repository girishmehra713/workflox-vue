import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useWorkflowStore } from '@/stores/workflowStore'
import { useGraphRules } from '@/composables/useGraphRules'
import type { Connection } from '@vue-flow/core'

describe('WorkflowCanvas integration', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('rejects self-connections', () => {
    const store = useWorkflowStore()
    store.addNode({
      id: 'A',
      type: 'trigger-manual',
      position: { x: 0, y: 0 },
      data: { label: 'A', nodeType: 'trigger-manual', config: {} },
    })
    const { isValidConnection } = useGraphRules()
    const connection: Connection = { source: 'A', target: 'A', sourceHandle: null, targetHandle: null }
    expect(isValidConnection(connection)).toBe(false)
  })

  it('rejects duplicate edges', () => {
    const store = useWorkflowStore()
    store.addNode({
      id: 'A',
      type: 'trigger-manual',
      position: { x: 0, y: 0 },
      data: { label: 'A', nodeType: 'trigger-manual', config: {} },
    })
    store.addNode({
      id: 'B',
      type: 'action-http',
      position: { x: 200, y: 0 },
      data: { label: 'B', nodeType: 'action-http', config: {} },
    })
    store.addEdge('A', 'B')

    const { isValidConnection } = useGraphRules()
    const connection: Connection = { source: 'A', target: 'B', sourceHandle: null, targetHandle: null }
    expect(isValidConnection(connection)).toBe(false)
  })

  it('rejects cyclic connections', () => {
    const store = useWorkflowStore()
    store.addNode({
      id: 'A',
      type: 'trigger-manual',
      position: { x: 0, y: 0 },
      data: { label: 'A', nodeType: 'trigger-manual', config: {} },
    })
    store.addNode({
      id: 'B',
      type: 'action-http',
      position: { x: 200, y: 0 },
      data: { label: 'B', nodeType: 'action-http', config: {} },
    })
    store.addEdge('A', 'B')

    const { isValidConnection } = useGraphRules()
    const connection: Connection = { source: 'B', target: 'A', sourceHandle: null, targetHandle: null }
    expect(isValidConnection(connection)).toBe(false)
  })

  it('allows valid connections', () => {
    const store = useWorkflowStore()
    store.addNode({
      id: 'A',
      type: 'trigger-manual',
      position: { x: 0, y: 0 },
      data: { label: 'A', nodeType: 'trigger-manual', config: {} },
    })
    store.addNode({
      id: 'B',
      type: 'action-http',
      position: { x: 200, y: 0 },
      data: { label: 'B', nodeType: 'action-http', config: {} },
    })

    const { isValidConnection } = useGraphRules()
    const connection: Connection = { source: 'A', target: 'B', sourceHandle: null, targetHandle: null }
    expect(isValidConnection(connection)).toBe(true)
  })
})
