import type { KeyValueStore } from './session'

/** A store in memory; `held` is what it holds, for a test to read or seed. */
export const memoryStore = (held = new Map<string, string>()): KeyValueStore => ({
  getItem: async (key) => held.get(key) ?? null,
  removeItem: async (key) => void held.delete(key),
  setItem: async (key, value) => void held.set(key, value),
})
