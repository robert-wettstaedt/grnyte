// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

describe('svelte.config version name', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('is the commit alone', async () => {
    vi.stubEnv('VERCEL_GIT_COMMIT_SHA', 'abc123')
    const { default: config } = await import(/* @vite-ignore */ './svelte.config.js?sha=abc123')
    expect(config.kit.version.name).toBe('abc123')
  })
})
