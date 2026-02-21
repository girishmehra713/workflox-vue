import type { WorkflowNode, WorkflowEdge } from '@/types/workflow'

/**
 * Kahn's algorithm for topological sort.
 * Returns sorted node IDs or null if a cycle exists.
 */
export function topologicalSort(
  nodes: WorkflowNode[],
  edges: WorkflowEdge[]
): string[] | null {
  const nodeIds = new Set(nodes.map((n) => n.id))
  const inDegree = new Map<string, number>()
  const adjacency = new Map<string, string[]>()

  for (const id of nodeIds) {
    inDegree.set(id, 0)
    adjacency.set(id, [])
  }

  for (const edge of edges) {
    if (!nodeIds.has(edge.source) || !nodeIds.has(edge.target)) continue
    adjacency.get(edge.source)!.push(edge.target)
    inDegree.set(edge.target, (inDegree.get(edge.target) ?? 0) + 1)
  }

  const queue: string[] = []
  for (const [id, deg] of inDegree) {
    if (deg === 0) queue.push(id)
  }

  const sorted: string[] = []
  while (queue.length > 0) {
    const current = queue.shift()!
    sorted.push(current)
    for (const neighbor of adjacency.get(current) ?? []) {
      const newDeg = (inDegree.get(neighbor) ?? 1) - 1
      inDegree.set(neighbor, newDeg)
      if (newDeg === 0) queue.push(neighbor)
    }
  }

  return sorted.length === nodeIds.size ? sorted : null
}

/**
 * Check if adding an edge would create a cycle using DFS.
 */
export function wouldCreateCycle(
  edges: WorkflowEdge[],
  newSource: string,
  newTarget: string
): boolean {
  // Build adjacency including the proposed new edge
  const adj = new Map<string, string[]>()
  for (const edge of edges) {
    if (!adj.has(edge.source)) adj.set(edge.source, [])
    adj.get(edge.source)!.push(edge.target)
  }
  if (!adj.has(newSource)) adj.set(newSource, [])
  adj.get(newSource)!.push(newTarget)

  // DFS from newTarget to see if we can reach newSource
  const visited = new Set<string>()
  const stack = [newTarget]
  while (stack.length > 0) {
    const node = stack.pop()!
    if (node === newSource) return true
    if (visited.has(node)) continue
    visited.add(node)
    for (const neighbor of adj.get(node) ?? []) {
      stack.push(neighbor)
    }
  }
  return false
}

/**
 * Get downstream node IDs from a given source.
 */
export function getDownstreamNodes(
  edges: WorkflowEdge[],
  sourceId: string
): Set<string> {
  const adj = new Map<string, string[]>()
  for (const edge of edges) {
    if (!adj.has(edge.source)) adj.set(edge.source, [])
    adj.get(edge.source)!.push(edge.target)
  }

  const downstream = new Set<string>()
  const stack = [sourceId]
  while (stack.length > 0) {
    const node = stack.pop()!
    if (downstream.has(node)) continue
    if (node !== sourceId) downstream.add(node)
    for (const neighbor of adj.get(node) ?? []) {
      stack.push(neighbor)
    }
  }
  return downstream
}
