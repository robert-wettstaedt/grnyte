let ids: readonly string[] = []
const listeners = new Set<() => void>()

const change = (next: readonly string[]) => {
  ids = next
  for (const listener of listeners) listener()
}

/** The refusals that were discarded and can still come back with Undo: no notice shows them and no form opens them. */
export const discarded = {
  add: (id: string) => change([...ids, id]),
  clear: () => change([]),
  /** The same list until it changes. */
  ids: () => ids,
  remove: (id: string) => change(ids.filter((other) => other !== id)),
  subscribe: (listener: () => void) => {
    listeners.add(listener)
    return () => void listeners.delete(listener)
  },
}
