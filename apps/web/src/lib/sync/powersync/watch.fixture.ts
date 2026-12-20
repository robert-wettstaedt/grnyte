export type FakeWatch = { closed: boolean; emit: (rows: unknown[]) => void; parameters: unknown[] }

type Listener = { onData?: (rows: unknown[]) => void }

/** A fake `WatchedQuery`, recorded in `watches`: `emit` sets `state` and tells the listeners, as PowerSync's does. */
export function fakeWatch(watches: FakeWatch[], parameters: unknown[] = []) {
  const listeners = new Set<Listener>()
  const state = { data: [] as unknown[], isLoading: true }
  const watch: FakeWatch = {
    closed: false,
    emit: (rows) => {
      Object.assign(state, { data: rows, isLoading: false })
      listeners.forEach((each) => each.onData?.(rows))
    },
    parameters,
  }
  watches.push(watch)
  return {
    close: async () => void (watch.closed = true),
    registerListener: (listener: Listener) => {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    state,
  }
}
