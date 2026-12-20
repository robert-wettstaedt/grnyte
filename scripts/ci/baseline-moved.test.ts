import { describe, expect, it } from 'vitest'
import { onlyMoved } from './baseline-moved.mjs'

const renames = new Map([['src/a.ts', 'apps/web/src/a.ts']])
const base = {
  clone_groups: ['src/a.ts:1-9|src/b.ts:3-11'],
  finding_counts: { 'src/a.ts': { crap_high: { count: 2 } } },
  target_keys: ['src/a.ts:high impact'],
}

describe('onlyMoved', () => {
  it('accepts a baseline whose only change is a renamed path', () => {
    const head = {
      clone_groups: ['apps/web/src/a.ts:1-9|src/b.ts:3-11'],
      finding_counts: { 'apps/web/src/a.ts': { crap_high: { count: 2 } } },
      target_keys: ['apps/web/src/a.ts:high impact'],
    }
    expect(onlyMoved(head, base, renames)).toBe(true)
  })

  it('accepts a baseline that shrank', () => {
    expect(onlyMoved({ finding_counts: { 'apps/web/src/a.ts': { crap_high: { count: 1 } } } }, base, renames)).toBe(
      true,
    )
  })

  it('refuses a new finding on a moved file', () => {
    const head = { finding_counts: { 'apps/web/src/a.ts': { crap_high: { count: 2 }, crap_moderate: { count: 1 } } } }
    expect(onlyMoved(head, base, renames)).toBe(false)
  })

  it('refuses a higher count', () => {
    expect(onlyMoved({ finding_counts: { 'apps/web/src/a.ts': { crap_high: { count: 3 } } } }, base, renames)).toBe(
      false,
    )
  })

  it('refuses a key under a path no rename explains', () => {
    expect(onlyMoved({ target_keys: ['apps/web/src/c.ts:high impact'] }, base, renames)).toBe(false)
  })
})
