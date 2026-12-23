import '@testing-library/jest-dom/vitest'
import { afterAll, vi } from 'vitest'

// A timeout nobody clears (svelte-bottom-sheet's focus timer) fires after the file's jsdom is gone and fails the run.
const pending = new Set()
const startTimeout = globalThis.setTimeout
globalThis.setTimeout = Object.assign((callback, ...rest) => {
  const id = startTimeout(
    (...args) => {
      pending.delete(id)
      callback(...args)
    },
    ...rest,
  )
  pending.add(id)
  return id
}, startTimeout)
export function cancelPendingTimeouts() {
  pending.forEach((id) => clearTimeout(id))
  pending.clear()
}
// An import nobody awaits (Modal's preload) runs without a document once the jsdom is gone. It can start a timeout too.
export async function endFile() {
  await vi.dynamicImportSettled()
  cancelPendingTimeouts()
}
afterAll(endFile, 30_000)

// A remote function cannot load under jsdom (see the `projects` comment in vite.config.ts), and every resource
// reaches one through the read source. By default a server read never answers; a test that needs answers mocks it.
vi.mock('$lib/sync/read/read.remote', () => ({
  readQuery: () => ({ current: undefined, error: undefined, refresh: async () => {} }),
}))
// Kit serves the dynamic env per request, so jsdom has none; a test that needs a value mocks it.
vi.mock('$env/dynamic/public', () => ({ env: {} }))
