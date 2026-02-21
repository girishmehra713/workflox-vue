import { vi } from 'vitest'

// Mock ResizeObserver for happy-dom
if (typeof ResizeObserver === 'undefined') {
  global.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  } as any
}

// Mock DragEvent
if (typeof DragEvent === 'undefined') {
  global.DragEvent = class DragEvent extends Event {
    dataTransfer: any
    constructor(type: string, init?: any) {
      super(type, init)
      this.dataTransfer = init?.dataTransfer || null
    }
  } as any
}
