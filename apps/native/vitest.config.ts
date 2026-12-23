import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // A busy machine takes seconds to open a database, which starts six worker threads.
    expect: { poll: { timeout: 10_000 } },
    globalSetup: './paraglide.mjs',
    // Closing the app of a test can wait for a renewal, which is tried again for 30 s.
    hookTimeout: 60_000,
    include: ['src/**/*.test.ts', '*.test.ts'],
    name: 'native',
    testTimeout: 30_000,
  },
})
