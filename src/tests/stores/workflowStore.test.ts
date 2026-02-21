import { describe, it, expect, beforeEach } from 'vitest'
import { setActivePinia, createPinia } from 'pinia'
import { useWorkflowStore } from '@/stores/workflowStore'
import type { WorkflowNode } from '@/types/workflow'

function makeNode(id: string): WorkflowNode {
  return {
    id,
    type: 'trigger-manual',
    position: { x: 0, y: 0 },
    data: { label: id, nodeType: 'trigger-manual', config: {} },
  }
}

describe('workflowStore', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
  })

  it('starts with empty nodes and edges', () => {
    const store = useWorkflowStore()
    expect(store.nodes).toHaveLength(0)
    expect(store.edges).toHaveLength(0)
  })

  it('addNode adds a node', () => {
    const store = useWorkflowStore()
    store.addNode(makeNode('A'))
    expect(store.nodes).toHaveLength(1)
    expect(store.nodes[0].id).toBe('A')
  })

  it('removeNode removes node and connected edges', () => {
    const store = useWorkflowStore()
    store.addNode(makeNode('A'))
    store.addNode(makeNode('B'))
    store.addEdge('A', 'B')
    expect(store.edges).toHaveLength(1)
    store.removeNode('A')
    expect(store.nodes).toHaveLength(1)
    expect(store.edges).toHaveLength(0)
  })

  it('addEdge creates an edge', () => {
    const store = useWorkflowStore()
    store.addNode(makeNode('A'))
    store.addNode(makeNode('B'))
    store.addEdge('A', 'B')
    expect(store.edges).toHaveLength(1)
    expect(store.edges[0].source).toBe('A')
    expect(store.edges[0].target).toBe('B')
  })

  it('removeEdge removes the edge', () => {
    const store = useWorkflowStore()
    store.addNode(makeNode('A'))
    store.addNode(makeNode('B'))
    store.addEdge('A', 'B')
    const edgeId = store.edges[0].id
    store.removeEdge(edgeId)
    expect(store.edges).toHaveLength(0)
  })

  it('updateNodeConfig updates config', () => {
    const store = useWorkflowStore()
    store.addNode(makeNode('A'))
    store.updateNodeConfig('A', { label: 'Updated', foo: 'bar' })
    expect(store.nodes[0].data.label).toBe('Updated')
    expect(store.nodes[0].data.config.foo).toBe('bar')
  })

  it('clear empties everything', () => {
    const store = useWorkflowStore()
    store.addNode(makeNode('A'))
    store.addNode(makeNode('B'))
    store.addEdge('A', 'B')
    store.clear()
    expect(store.nodes).toHaveLength(0)
    expect(store.edges).toHaveLength(0)
  })

  it('loadWorkflow replaces state', () => {
    const store = useWorkflowStore()
    store.addNode(makeNode('X'))
    store.loadWorkflow({
      nodes: [makeNode('A'), makeNode('B')],
      edges: [],
      viewport: { x: 10, y: 20, zoom: 1.5 },
    })
    expect(store.nodes).toHaveLength(2)
    expect(store.viewport.x).toBe(10)
  })

  it('isDirty tracking', () => {
    const store = useWorkflowStore()
    expect(store.isDirty).toBe(false)
    store.addNode(makeNode('A'))
    expect(store.isDirty).toBe(true)
    store.markClean()
    expect(store.isDirty).toBe(false)
  })
})
