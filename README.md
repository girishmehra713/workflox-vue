# Workflow / Automation Builder

A node-based workflow builder as a pure frontend Vue.js app. Features a drag-and-drop canvas UX, dynamic configuration forms, undo/redo state management, local persistence, and a visual run preview (simulation).

## Quick Start

```bash
npm install
npm run dev      # Start dev server
npm run build    # Production build
npm run test     # Run test suite
```

## Architecture Overview

### Tech Stack

| Layer | Choice |
|---|---|
| Framework | Vue 3 + TypeScript + Vite |
| Graph/Canvas | `@vue-flow/core` + `@vue-flow/background` + `@vue-flow/controls` + `@vue-flow/minimap` |
| State | Pinia + Immer (immutable snapshots for undo/redo) |
| Validation | Zod (schema-driven config forms) |
| Styling | TailwindCSS v4 |
| Utilities | `@vueuse/core` (debounce), `nanoid` (IDs) |
| Testing | Vitest + `@vue/test-utils` + happy-dom |

### Folder Structure

```
src/
├── main.ts                     # App entry, Pinia + VueFlow setup
├── App.vue                     # Root: keyboard shortcuts, persistence init
├── types/                      # TypeScript interfaces
│   ├── workflow.ts             # WorkflowNode, WorkflowEdge, Viewport
│   ├── nodes.ts                # NodeType enum, NodeDefinition, HandleDefinition
│   ├── runner.ts               # RunState, StepLog, ExecutionStatus
│   └── history.ts              # WorkflowSnapshot, HistoryEntry
├── schemas/                    # One Zod schema per node type
│   ├── trigger-manual.schema.ts
│   ├── trigger-webhook.schema.ts
│   ├── action-http.schema.ts
│   ├── action-email.schema.ts
│   ├── action-sms.schema.ts
│   ├── action-delay.schema.ts
│   ├── logic-condition.schema.ts
│   └── logic-transform.schema.ts
├── data/
│   ├── nodeRegistry.ts         # NODE_REGISTRY: single source of truth
│   └── samples/                # 2 sample workflow JSONs
├── stores/
│   ├── workflowStore.ts        # Nodes, edges, viewport (Pinia)
│   ├── historyStore.ts         # Undo/redo stack (Immer snapshots, max 50)
│   ├── uiStore.ts              # Selected node, panel visibility, grid
│   └── runnerStore.ts          # Execution state, logs
├── composables/
│   ├── useHistory.ts           # Push/undo/redo helpers
│   ├── useGraphRules.ts        # Cycle detection, isValidConnection
│   ├── usePersistence.ts       # Autosave (debounced 2s), save/load localStorage
│   ├── useKeyboardShortcuts.ts # Ctrl+Z, Delete, Ctrl+A, Ctrl+D, Escape
│   ├── useNodeDrop.ts          # Drag from palette -> drop on canvas
│   └── useWorkflowRunner.ts    # Topo-order simulation, mock execution
├── utils/
│   ├── graph.ts                # Kahn's algorithm, topological sort, cycle detection
│   ├── schemaToFields.ts       # Zod schema -> FieldDescriptor[] for dynamic forms
│   ├── nodeFactory.ts          # Creates node with defaults from schema
│   ├── id.ts                   # nanoid helpers
│   └── storage.ts              # localStorage read/write with error handling
├── components/
│   ├── layout/                 # AppShell, TopBar, StatusBar
│   ├── palette/                # NodePalette, PaletteCategory, PaletteItem
│   ├── canvas/                 # WorkflowCanvas (VueFlow wrapper), EdgeLabel
│   ├── nodes/                  # BaseNode + 8 node type components
│   ├── config/                 # ConfigPanel, SchemaForm, field components
│   └── runner/                 # RunnerPanel, RunnerControls, RunnerLog
└── tests/
    ├── utils/graph.test.ts
    ├── stores/historyStore.test.ts
    ├── stores/workflowStore.test.ts
    ├── components/SchemaForm.test.ts
    └── components/WorkflowCanvas.test.ts
```

### State Shape

```typescript
// workflowStore (Pinia) - Single source of truth
{
  nodes: WorkflowNode[]    // VueFlow nodes with data.config, data.status
  edges: WorkflowEdge[]    // VueFlow edges with optional sourceHandle
  viewport: Viewport       // { x, y, zoom }
  isDirty: boolean         // Unsaved changes indicator
}

// historyStore - Undo/redo
{
  undoStack: WorkflowSnapshot[]  // Max 50 entries
  redoStack: WorkflowSnapshot[]  // Cleared on new push
}

// uiStore - UI state
{
  selectedNodeId: string | null
  configPanelOpen: boolean
  runnerPanelOpen: boolean
  snapToGrid: boolean
}

// runnerStore - Execution state
{
  status: 'idle' | 'running' | 'paused' | 'completed' | 'stopped'
  logs: StepLog[]
  currentNodeId: string | null
}
```

### Key Design Decisions

1. **VueFlow in Controlled Mode**: `workflowStore` owns nodes/edges via `v-model`, making Pinia the single source of truth for reliable undo/redo.

2. **Full Snapshots for Undo/Redo**: Each mutation captures `{ nodes, edges }` using Immer's `produce()` for structural sharing. Capped at 50 entries. Simpler and more reliable than patch-based undo.

3. **NODE_REGISTRY as Single Source of Truth**: One registry maps `NodeType -> { schema, component, handles, color, icon, defaults }`. Palette, config panel, canvas, and runner all read from it.

4. **Zod Schema Introspection for Dynamic Forms**: `schemaToFields()` converts a Zod v4 schema's shape into `FieldDescriptor[]`, which `SchemaForm.vue` renders. No separate field config to maintain.

5. **Mock Execution for Run Preview**: No real HTTP calls. Nodes simulate with delays (500-1500ms). Condition nodes evaluate expressions against a mock context.

## How to Add a New Node Type

Adding a new node type requires 3 files:

### 1. Create a Zod Schema

```typescript
// src/schemas/action-slack.schema.ts
import { z } from 'zod'

export const actionSlackSchema = z.object({
  label: z.string().min(1, 'Label is required'),
  channel: z.string().min(1, 'Channel is required'),
  message: z.string().min(1, 'Message is required'),
})
```

### 2. Create a Node Component

```vue
<!-- src/components/nodes/ActionSlackNode.vue -->
<script setup lang="ts">
import BaseNode from './BaseNode.vue'
defineProps<{
  id: string
  data: { label: string; nodeType: string; config: Record<string, unknown>; status?: string }
  selected?: boolean
}>()
</script>
<template>
  <BaseNode :id="id" :data="data" :selected="selected">
    <span>#{{ data.config.channel || 'no channel' }}</span>
  </BaseNode>
</template>
```

### 3. Register in NODE_REGISTRY

```typescript
// In src/data/nodeRegistry.ts
[NodeType.ActionSlack]: {
  type: NodeType.ActionSlack,
  label: 'Send Slack',
  description: 'Post to Slack channel',
  category: 'action',
  color: '#3b82f6',
  icon: '#',
  schema: actionSlackSchema,
  component: ActionSlackNode,
  handles: [
    { id: 'target', type: 'target', position: 'top' },
    { id: 'source', type: 'source', position: 'bottom' },
  ],
  defaults: { label: 'Send Slack', channel: '', message: '' },
},
```

That's it. The palette, config panel, canvas, and runner will automatically pick up the new node type.

## Undo/Redo Logic

1. Before any mutating action (add/remove/move node, add/remove edge, update config), `pushSnapshot()` captures the current `{ nodes, edges }` using Immer's structural sharing.
2. The snapshot is pushed onto `undoStack` (max 50). `redoStack` is cleared.
3. **Undo**: Pops from `undoStack`, pushes current state to `redoStack`, restores the popped snapshot.
4. **Redo**: Pops from `redoStack`, pushes current state to `undoStack`, restores the popped snapshot.
5. Keyboard bindings: `Ctrl+Z` (undo), `Ctrl+Shift+Z` / `Ctrl+Y` (redo).

## Node Types

| Category | Type | Description |
|---|---|---|
| Trigger | Manual Trigger | Start workflow manually |
| Trigger | Webhook Trigger | Start on webhook event |
| Action | HTTP Request | Make an HTTP request |
| Action | Send Email | Send an email message |
| Action | Send SMS | Send an SMS message |
| Action | Delay | Wait for a specified time |
| Logic | Condition | Branch based on condition (True/False handles) |
| Logic | Transform | Transform data with expressions |

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl+Z` | Undo |
| `Ctrl+Shift+Z` / `Ctrl+Y` | Redo |
| `Delete` / `Backspace` | Remove selected nodes/edges |
| `Ctrl+A` | Select all nodes |
| `Ctrl+D` | Duplicate selected nodes |
| `Escape` | Close config panel / deselect |

## Sample Workflows

Two sample workflows are included and can be loaded from the "Samples" dropdown in the top bar:

1. **Lead Welcome Flow**: Webhook trigger -> Condition (check status) -> Email (welcome) / SMS (notify sales) -> Delay -> HTTP (update CRM)
2. **Abandoned Cart Flow**: Webhook trigger -> Delay -> HTTP (check status) -> Condition -> Email (reminder) + SMS follow-up / Transform (log conversion)

## Testing

```bash
npm run test        # Run all tests once
npm run test:watch  # Watch mode
```

Tests cover:
- **Graph utilities**: Topological sort, cycle detection, downstream node finding (11 tests)
- **History store**: Push/undo/redo stack behavior, cap at 50 entries (8 tests)
- **Workflow store**: Add/remove nodes/edges, config updates, load/clear (9 tests)
- **SchemaForm**: Field rendering from Zod schema, validation state (3 tests)
- **Canvas rules**: Self-connection rejection, duplicate edge rejection, cycle rejection (4 tests)

---

# Implementation Plan

## Context

The PRD requires a **node-based workflow builder** as a pure frontend Vue.js app. This is a greenfield project (only `PRD.txt` exists). The app must support drag-and-drop canvas UX, dynamic config forms, undo/redo, local persistence, and a visual run preview (simulation). The goal is to deliver a fully functional assignment with all features from the PRD checklist.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Vue 3 + TypeScript + Vite |
| Graph/Canvas | `@vue-flow/core` + `@vue-flow/background` + `@vue-flow/controls` + `@vue-flow/minimap` |
| State | Pinia + Immer (immutable snapshots for undo/redo) |
| Validation | Zod (schema-driven config forms) |
| Styling | TailwindCSS |
| Utilities | `@vueuse/core` (debounce, keyboard), `nanoid` (IDs) |
| Testing | Vitest + `@vue/test-utils` + happy-dom |

---

## Key Architecture Decisions

### 1. VueFlow in Controlled Mode
`workflowStore` owns `nodes[]` and `edges[]`, passed via `v-model` to `<VueFlow>`. This makes Pinia the single source of truth, enabling reliable undo/redo snapshots.

### 2. Full Snapshots for Undo/Redo (not patches)
Each mutation snapshots `{ nodes, edges }` using Immer's `produce` for structural sharing. Capped at 50 entries. Simpler and more reliable than patch-based undo -- worth the minor memory trade-off.

### 3. NODE_REGISTRY as Single Source of Truth
One registry maps `NodeType -> { schema, component, handles, color, icon, defaults }`. The palette, config panel, canvas, and runner all read from it. Adding a new node type = 1 schema file + 1 component + 1 registry entry.

### 4. Zod Schema Introspection for Dynamic Forms
`schemaToFields()` converts a Zod schema's shape into `FieldDescriptor[]`, which `SchemaForm.vue` renders. No separate field config to maintain -- the schema IS the form definition.

### 5. Mock Execution for Run Preview
No real HTTP calls. Nodes simulate with delays (500-1500ms). Condition nodes evaluate a simple expression against a mock context. This avoids CORS/security issues while demonstrating the visual flow.

---

## Implementation Phases

### Phase 1: Project Scaffolding
- `npm create vite@latest` with vue-ts template
- Install all dependencies (vue-flow, pinia, immer, zod, tailwindcss, vueuse, nanoid, vitest)
- Configure Tailwind, tsconfig paths, Vite aliases
- Define all TypeScript types
- Create `AppShell.vue` with 3-column layout + `TopBar.vue`

### Phase 2: Canvas + Nodes + Drag-and-Drop
- `WorkflowCanvas.vue` wrapping `<VueFlow>` with Background, MiniMap, Controls
- `BaseNode.vue` + all 8 node type components
- `NODE_REGISTRY` with all definitions
- `NodePalette.vue` with draggable items
- `useNodeDrop` composable (palette -> canvas drop)
- `useGraphRules` -- cycle detection via Kahn's, `isValidConnection`
- Wire `onConnect` -> addEdge, snap-to-grid toggle

### Phase 3: Config Panel + Validation
- `schemaToFields.ts` utility (Zod -> FieldDescriptor[])
- All field components (Text, Number, Select, Textarea, KeyValue, Checkbox)
- `SchemaForm.vue` -- render fields, live `schema.safeParse()` on change
- `ConfigPanel.vue` -- slide-in on node select
- Save button disabled until form valid

### Phase 4: Undo/Redo + Persistence
- `historyStore` with push/undo/redo/canUndo/canRedo
- `useHistory` composable -- Immer snapshots, Ctrl+Z / Ctrl+Shift+Z
- Integrate `pushSnapshot` into all mutating workflowStore actions
- `usePersistence` -- debounced autosave (2s), explicit Save/Load, viewport restore
- Dirty indicator in TopBar/StatusBar

### Phase 5: Run Preview
- `topologicalSort` in graph utils
- `useWorkflowRunner` -- topo-order execution loop, mock delays, mock outcomes
- `RunnerPanel.vue` with controls (Play/Pause/Step/Stop) and log entries
- Node highlighting: pulsing ring (active), green (success), red (error), dimmed (skipped)
- Condition branching: evaluate expression, mark false-branch as skipped
- Animated edges during execution

### Phase 6: Edge Labels + Keyboard Shortcuts + Polish
- Edge labels for condition True/False branches
- Edge deletion (Backspace), rewiring
- Keyboard shortcuts: Delete, Ctrl+A, Ctrl+D (duplicate), Escape
- Multi-select (VueFlow built-in Shift+click + drag box)
- Accessible focus rings, aria-labels

### Phase 7: Tests + Samples + README
- `graph.test.ts` -- cycle detection, topo sort with known fixtures
- `historyStore.test.ts` -- push/undo/redo stack behavior
- `SchemaForm.test.ts` -- invalid input disables Save
- `workflowStore.test.ts` -- add/remove nodes/edges
- 2 sample JSONs: `lead-welcome.json`, `abandoned-cart.json`
- `README.md`: architecture overview, state shape, how to add a node type, undo/redo logic

---

## Verification Plan

1. **Canvas flow**: Create nodes from palette -> connect -> configure via panel -> save -> reload page -> workflow intact -> run preview executes correctly
2. **Validation**: Open config panel, enter invalid data -> Save disabled; fix data -> Save enabled
3. **Undo/Redo**: Add 3 nodes, Ctrl+Z x3 (all removed), Ctrl+Shift+Z x3 (all restored)
4. **Persistence**: Build workflow, refresh browser, confirm nodes/edges/viewport restored
5. **Run Preview**: Run sample workflow, verify topo-order execution, condition branching (true/false paths), logs show success/error/skipped
6. **Tests**: `npm run test` -- all test files pass
7. **Sample Workflows**: Import both JSON samples, verify they render correctly and run successfully
