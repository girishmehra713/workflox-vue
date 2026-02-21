import { describe, it, expect } from 'vitest'
import { topologicalSort, wouldCreateCycle, getDownstreamNodes } from '@/utils/graph'
import type { WorkflowNode, WorkflowEdge } from '@/types/workflow'

function makeNode(id: string): WorkflowNode {
  return {
    id,
    type: 'trigger-manual',
    position: { x: 0, y: 0 },
    data: { label: id, nodeType: 'trigger-manual', config: {} },
  }
}

function makeEdge(source: string, target: string): WorkflowEdge {
  return { id: `${source}-${target}`, source, target }
}

describe('topologicalSort', () => {
  it('sorts a simple linear graph', () => {
    const nodes = [makeNode('A'), makeNode('B'), makeNode('C')]
    const edges = [makeEdge('A', 'B'), makeEdge('B', 'C')]
    const result = topologicalSort(nodes, edges)
    expect(result).toEqual(['A', 'B', 'C'])
  })

  it('sorts a diamond graph', () => {
    const nodes = [makeNode('A'), makeNode('B'), makeNode('C'), makeNode('D')]
    const edges = [
      makeEdge('A', 'B'),
      makeEdge('A', 'C'),
      makeEdge('B', 'D'),
      makeEdge('C', 'D'),
    ]
    const result = topologicalSort(nodes, edges)
    expect(result).not.toBeNull()
    expect(result!.indexOf('A')).toBeLessThan(result!.indexOf('B'))
    expect(result!.indexOf('A')).toBeLessThan(result!.indexOf('C'))
    expect(result!.indexOf('B')).toBeLessThan(result!.indexOf('D'))
    expect(result!.indexOf('C')).toBeLessThan(result!.indexOf('D'))
  })

  it('returns null for a cycle', () => {
    const nodes = [makeNode('A'), makeNode('B'), makeNode('C')]
    const edges = [makeEdge('A', 'B'), makeEdge('B', 'C'), makeEdge('C', 'A')]
    expect(topologicalSort(nodes, edges)).toBeNull()
  })

  it('handles disconnected nodes', () => {
    const nodes = [makeNode('A'), makeNode('B')]
    const edges: WorkflowEdge[] = []
    const result = topologicalSort(nodes, edges)
    expect(result).toHaveLength(2)
    expect(result).toContain('A')
    expect(result).toContain('B')
  })

  it('handles single node', () => {
    const nodes = [makeNode('A')]
    const result = topologicalSort(nodes, [])
    expect(result).toEqual(['A'])
  })
})

describe('wouldCreateCycle', () => {
  it('detects simple cycle', () => {
    const edges = [makeEdge('A', 'B')]
    expect(wouldCreateCycle(edges, 'B', 'A')).toBe(true)
  })

  it('detects transitive cycle', () => {
    const edges = [makeEdge('A', 'B'), makeEdge('B', 'C')]
    expect(wouldCreateCycle(edges, 'C', 'A')).toBe(true)
  })

  it('allows valid edge', () => {
    const edges = [makeEdge('A', 'B')]
    expect(wouldCreateCycle(edges, 'A', 'C')).toBe(false)
  })

  it('allows parallel edge', () => {
    const edges = [makeEdge('A', 'B'), makeEdge('A', 'C')]
    expect(wouldCreateCycle(edges, 'B', 'C')).toBe(false)
  })
})

describe('getDownstreamNodes', () => {
  it('finds all downstream nodes', () => {
    const edges = [makeEdge('A', 'B'), makeEdge('B', 'C'), makeEdge('A', 'D')]
    const result = getDownstreamNodes(edges, 'A')
    expect(result).toEqual(new Set(['B', 'C', 'D']))
  })

  it('returns empty for leaf node', () => {
    const edges = [makeEdge('A', 'B')]
    const result = getDownstreamNodes(edges, 'B')
    expect(result.size).toBe(0)
  })
})
