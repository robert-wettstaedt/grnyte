import '@testing-library/jest-dom/vitest'
import { vi } from 'vitest'

// A remote function cannot load under jsdom (see the `projects` comment in vite.config.ts), and every resource
// reaches one through the read source. By default a server read never answers; a test that needs answers mocks it.
vi.mock('$lib/sync/read/read.remote', () => ({
  readQuery: () => ({ current: undefined, error: undefined, refresh: async () => {} }),
}))
// Kit serves the dynamic env per request, so jsdom has none; a test that needs a value mocks it.
vi.mock('$env/dynamic/public', () => ({ env: {} }))
