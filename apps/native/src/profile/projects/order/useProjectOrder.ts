import { useSyncExternalStore } from 'react'
import type { ProjectOrder } from './order'

export function orderStore() {
  let order: ProjectOrder = 'recent'
  const listeners = new Set<() => void>()
  return {
    get: () => order,
    set(next: ProjectOrder) {
      if (next === order) return
      order = next
      for (const tell of listeners) tell()
    },
    subscribe: (tell: () => void) => (listeners.add(tell), () => void listeners.delete(tell)),
  }
}

const store = orderStore()

/** The order of the projects and a way to choose it: one for both lists and the page of each, until the app closes. */
export const useProjectOrder = () => [useSyncExternalStore(store.subscribe, store.get), store.set] as const
