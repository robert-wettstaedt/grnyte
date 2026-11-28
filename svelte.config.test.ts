// @vitest-environment node
import { afterEach, describe, expect, it, vi } from 'vitest'

/** The config computes its version once at import, so each case imports a fresh copy. */
async function versionName(engine: string) {
  // '' rather than unset: `loadEnv` would otherwise fall back to the developer's `.env`.
  vi.stubEnv('PUBLIC_SYNC_ENGINE', engine)
  vi.stubEnv('VERCEL_GIT_COMMIT_SHA', 'abc123')
  const { default: config } = await import(/* @vite-ignore */ `./svelte.config.js?engine=${engine}`)
  return config.kit.version.name as string
}

describe('svelte.config version name', () => {
  afterEach(() => vi.unstubAllEnvs())

  it('differs between the two engines of one commit, so open tabs see a switch as a new build', async () => {
    expect(await versionName('powersync')).toBe('abc123-powersync')
    expect(await versionName('zero')).toBe('abc123-zero')
  })

  it('names Zero when the engine is unset', async () => {
    expect(await versionName('')).toBe('abc123-zero')
  })
})
