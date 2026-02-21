import { onMounted, onUnmounted } from 'vue'
import { useWorkflowStore } from '@/stores/workflowStore'
import { useUiStore } from '@/stores/uiStore'
import { useHistory } from './useHistory'

export function useKeyboardShortcuts() {
  const workflowStore = useWorkflowStore()
  const uiStore = useUiStore()
  const { undo, redo, pushSnapshot } = useHistory()

  function handleKeydown(e: KeyboardEvent) {
    const target = e.target as HTMLElement
    // Don't intercept when typing in inputs
    if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT') {
      return
    }

    // Ctrl+Z - Undo
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === 'z') {
      e.preventDefault()
      undo()
      return
    }

    // Ctrl+Shift+Z - Redo
    if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === 'z') {
      e.preventDefault()
      redo()
      return
    }

    // Ctrl+Y - Redo (alternative)
    if ((e.ctrlKey || e.metaKey) && e.key === 'y') {
      e.preventDefault()
      redo()
      return
    }

    // Delete/Backspace - Remove selected nodes
    if (e.key === 'Delete' || e.key === 'Backspace') {
      const selectedNodes = workflowStore.nodes.filter((n) => n.selected)
      const selectedEdges = workflowStore.edges.filter((e) => e.selected)
      if (selectedNodes.length > 0 || selectedEdges.length > 0) {
        e.preventDefault()
        pushSnapshot()
        selectedNodes.forEach((n) => workflowStore.removeNode(n.id))
        selectedEdges.forEach((edge) => workflowStore.removeEdge(edge.id))
      }
      return
    }

    // Escape - Deselect / close panel
    if (e.key === 'Escape') {
      uiStore.closeConfigPanel()
      return
    }

    // Ctrl+A - Select all
    if ((e.ctrlKey || e.metaKey) && e.key === 'a') {
      e.preventDefault()
      workflowStore.setNodes(
        workflowStore.nodes.map((n) => ({ ...n, selected: true }))
      )
      return
    }

    // Ctrl+D - Duplicate selected
    if ((e.ctrlKey || e.metaKey) && e.key === 'd') {
      e.preventDefault()
      const selected = workflowStore.nodes.filter((n) => n.selected)
      if (selected.length > 0) {
        pushSnapshot()
        selected.forEach((n) => workflowStore.duplicateNode(n.id))
      }
      return
    }
  }

  onMounted(() => {
    window.addEventListener('keydown', handleKeydown)
  })

  onUnmounted(() => {
    window.removeEventListener('keydown', handleKeydown)
  })
}
