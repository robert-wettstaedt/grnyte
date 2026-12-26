import { configDefaults, defineConfig, mergeConfig } from 'vitest/config'
import base from './vitest.config'

// Stryker runs tests in worker threads, which keep the time zone they started with: a test that swaps
// `process.env.TZ` reads the old zone and fails the first run.
export default mergeConfig(
  base,
  defineConfig({ test: { exclude: [...configDefaults.exclude, 'src/entities/feed/event/card/cardView.test.ts'] } }),
)
