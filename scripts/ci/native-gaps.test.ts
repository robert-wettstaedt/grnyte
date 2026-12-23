import { spawnSync } from 'node:child_process'
import { cpSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { GAPS } from '../../apps/native/src/ui/gaps'

const script = join(import.meta.dirname, 'native-gaps.mjs')
const run = (path: string) => spawnSync(process.execPath, [path], { encoding: 'utf8' })

/** A copy of the check beside a list of its own. */
let root: string
const runWith = (gaps: string[]) => {
  writeFileSync(join(root, 'apps/native/src/ui/gaps.ts'), `export const GAPS = ${JSON.stringify(gaps)} as const\n`)
  return run(join(root, 'scripts/ci/native-gaps.mjs'))
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'native-gaps-'))
  mkdirSync(join(root, 'apps/native/src/ui'), { recursive: true })
  cpSync(script, join(root, 'scripts/ci/native-gaps.mjs'))
})
afterEach(() => rmSync(root, { force: true, recursive: true }))

it('refuses while a gap is left, and names each', () => {
  const { status, stderr } = runWith(['add-route', 'report'])
  expect(status).toBe(1)
  expect(stderr).toContain('add-route, report')
})

it('lets a release go once no gap is left', () => {
  expect(runWith([]).status).toBe(0)
})

it("reads the app's own list", () => {
  const { status, stderr } = run(script)
  expect(status).toBe(GAPS.length === 0 ? 0 : 1)
  expect(stderr).toContain(GAPS.join(', '))
})
