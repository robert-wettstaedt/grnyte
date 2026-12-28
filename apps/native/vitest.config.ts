import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // Opening a database starts six worker threads: a stalled CI machine took 14 s for it.
    expect: { poll: { timeout: 25_000 } },
    globalSetup: './paraglide.mjs',
    // Closing the app of a test can wait for a renewal, which is tried again for 30 s.
    hookTimeout: 60_000,
    include: ['src/**/*.test.ts', '*.test.ts'],
    name: 'native',
    testTimeout: 60_000,
  },
})
