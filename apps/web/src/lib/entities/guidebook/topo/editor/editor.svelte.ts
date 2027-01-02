import type { EditLine } from '@grnyte/shared/topo/editor/line'
import { EMPTY, TopoEditor } from '@grnyte/shared/topo/editor/session'

/** The shared drawing session over Svelte state. `committedFor` answers undefined while a topo's lines are not known. */
export function createTopoEditor(committedFor: (topoId: number) => EditLine[] | undefined): TopoEditor {
  let state = $state.raw(EMPTY)
  return new TopoEditor(committedFor, {
    get: () => state,
    set: (next) => {
      state = next
    },
  })
}
