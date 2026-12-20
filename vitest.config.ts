import { configDefaults, defineConfig } from 'vitest/config'

// Tests of the tooling that stays at the root. Each workspace runs its own Vitest from its own folder.
export default defineConfig({
  test: {
    environment: 'node',
    exclude: [...configDefaults.exclude, '**/.claude/**'],
    include: ['deployment/**/*.test.{ts,mjs}', 'scripts/**/*.test.ts'],
    name: 'repo',
  },
})
