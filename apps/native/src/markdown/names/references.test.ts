import { getReferences } from '@grnyte/shared/markdown/remark-references'
import { deviceSchema } from '@grnyte/shared/powersync/localTables'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { markdownTree } from '../text/tree'
import { answersOf, nameReferences, NAMES_SQL, namesParameters, referencesOf, type NameRow } from './references'

let dir: string
let db: PowerSyncDatabase

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-markdown-'))
  db = new PowerSyncDatabase({
    database: { dbFilename: 'a.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: deviceSchema,
  })
  await db.execute(`insert into areas (id, nid, name) values ('a', 1, 'Ost'), ('a2', 2, 'Other')`)
  await db.execute(`insert into blocks (id, nid, name, "order") values ('b', 3, ' ', 4)`)
  await db.execute(`insert into routes (id, nid, name) values ('r', 1, 'Riss'), ('r2', 2, '')`)
  await db.execute(`insert into users (id, nid, username) values ('u', 7, 'anna')`)
})

afterAll(async () => {
  await db.close()
  rmSync(dir, { force: true, recursive: true })
})

/** What the reader sees, with every stream giving the same answer. */
async function shown(markdown: string, answer: 'answered' | 'arriving' | 'unanswered') {
  const ids = getReferences(markdown)
  const answers = { areas: answer, blocks: answer, routes: answer, users: answer }
  const rows = await db.getAll<NameRow>(NAMES_SQL, namesParameters(ids, answers))
  return JSON.stringify(markdownTree(nameReferences(markdown, referencesOf(ids, rows, answers)), [], false).blocks)
}

describe('references', () => {
  it('shows the name of each kind, with the fallback the PWA gives a nameless one', async () => {
    const out = await shown('!areas:1! !blocks:3! !Routes:1! !routes:2! !users:7!', 'answered')
    for (const name of ['"Ost"', '"Block 5"', '"Riss"', '"Unnamed"', '"@anna"']) expect(out).toContain(name)
    expect(out).not.toContain('Other')
  })

  it('marks a name still on its way for a placeholder, and not a "…" somebody wrote', async () => {
    const out = await shown('see !routes:1! … !routes:99!', 'arriving')
    expect(out).toContain('Riss')
    expect(out.match(/"arriving":true/g)).toHaveLength(1)
    expect(out).toContain('" … "')
    expect(out).not.toContain('99')
    expect(out).not.toContain('not found')
  })

  it('says "not found" once answered', async () => {
    expect(await shown('!routes:99!', 'answered')).toContain('Route not found')
  })

  it('takes no row of another kind with the same id for the one a text names', async () => {
    const out = await shown('!areas:7! !users:7!', 'answered')
    expect(out).toContain('Area not found')
    expect(out).toContain('@anna')
  })

  it('answers each kind on its own', () => {
    const answers = { areas: 'arriving', blocks: 'answered', routes: 'unanswered', users: 'answered' } as const
    const text = '!areas:9! !BLOCKS:9! !routes:9!'
    const references = referencesOf(getReferences(text), [], answers)
    const out = JSON.stringify(markdownTree(nameReferences(text, references), [], false).blocks)
    expect(out).toMatch(/"arriving":true.*Block not found.*Route unavailable offline/)
  })

  it('says "unavailable" when the device could not know', async () => {
    expect(await shown('!blocks:99!', 'unanswered')).toContain('Block unavailable offline')
  })
})

it.each([
  ['areas', 'map'],
  ['blocks', 'map'],
  ['routes', 'guidebook'],
  ['users', 'members'],
] as const)('reads whether %s have arrived from the %s stream', (type, stream) => {
  const synced = (name: string) => ({
    connected: true,
    downloadError: undefined,
    forStream: (asked: { name: string }) =>
      (asked.name === name
        ? { subscription: { hasSynced: true, lastSyncedAt: new Date(12_000) } }
        : undefined) as never,
  })
  expect(answersOf(synced(stream), 10_000)[type]).toBe('answered')
  expect(answersOf(synced('other'), 10_000)[type]).toBe('arriving')
})
