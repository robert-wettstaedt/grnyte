// @ts-check

/** Mutation run over the package's modules against the `shared` Vitest project: `npm run test:mutation`. */
/** @type {import('@stryker-mutator/api/core').PartialStrykerOptions} */
export default {
  $schema: '../../node_modules/@stryker-mutator/core/schema/stryker-schema.json',
  incremental: true,
  // The generated schema is data, and its test needs Postgres in the web app.
  mutate: ['src/**/*.ts', '!src/**/*.test.ts', '!src/**/*.harness.ts', '!src/powersync/schema.ts'],
  reporters: ['html', 'clear-text', 'progress'],
  testRunner: 'vitest',
  vitest: { configFile: 'vitest.stryker.config.ts' },
}
