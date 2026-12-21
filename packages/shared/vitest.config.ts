import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    // Date tests must not depend on the machine's time zone.
    env: { TZ: 'UTC' },
    environment: 'node',
    include: ['src/**/*.test.ts'],
    name: 'shared',
  },
})
