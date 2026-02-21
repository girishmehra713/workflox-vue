<script setup lang="ts">
import TopBar from './TopBar.vue'
import StatusBar from './StatusBar.vue'
import NodePalette from '@/components/palette/NodePalette.vue'
import WorkflowCanvas from '@/components/canvas/WorkflowCanvas.vue'
import ConfigPanel from '@/components/config/ConfigPanel.vue'
import RunnerPanel from '@/components/runner/RunnerPanel.vue'
</script>

<template>
  <div class="flex flex-col h-screen w-screen overflow-hidden">
    <TopBar />

    <div class="flex flex-1 overflow-hidden">
      <NodePalette />

      <div class="flex flex-col flex-1 overflow-hidden">
        <WorkflowCanvas />
        <RunnerPanel />
      </div>

      <ConfigPanel />
    </div>

    <StatusBar />
  </div>
</template>
