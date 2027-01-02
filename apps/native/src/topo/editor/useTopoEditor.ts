import type { EditLine } from '@grnyte/shared/topo/editor/line'
import { EMPTY, TopoEditor, type EditorState, type EditorStore } from '@grnyte/shared/topo/editor/session'
import { useState, useSyncExternalStore } from 'react'

/** Holds the state of one editor and tells when it is another. */
export function editorStore(start: EditorState = EMPTY): EditorStore & { subscribe(heard: () => void): () => void } {
  let state = start
  const listeners = new Set<() => void>()
  return {
    get: () => state,
    set: (next) => {
      state = next
      for (const heard of listeners) heard()
    },
    subscribe: (heard) => {
      listeners.add(heard)
      return () => listeners.delete(heard)
    },
  }
}

/** The shared drawing session for as long as the page is open. `committedFor` answers the device's lines of a topo. */
export function useTopoEditor(
  committedFor: (topoId: number) => EditLine[] | undefined,
  start?: EditorState,
): TopoEditor {
  // A kept editor would look unchanged to what reads it, and show its first state for good.
  'use no memo'
  const [store] = useState(() => editorStore(start))
  useSyncExternalStore(store.subscribe, store.get)
  return new TopoEditor(committedFor, store)
}
