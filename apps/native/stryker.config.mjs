// @ts-check

/** Mutation run over the app's plain modules against the `native` Vitest project: `npm run test:mutation`. */
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  $schema: '../../node_modules/@stryker-mutator/core/schema/stryker-schema.json',
  // The copy ignores no .gitignore: keep the native projects and the env files out of it.
  ignorePatterns: ['android', 'ios', '.expo', '.env*'],
  incremental: true,
  // The icon generator and what it writes stay as they are: a test compares the written files byte for byte.
  mutate: ['src/**/*.ts', '!src/**/*.test.ts', '!src/**/*.harness.ts', '!src/icons/{generate,generated,drawables}.ts'],
  reporters: ['html', 'clear-text', 'progress'],
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.config.ts' },
}
