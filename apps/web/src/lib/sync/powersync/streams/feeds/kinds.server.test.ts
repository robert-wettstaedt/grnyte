import { eventCard } from '$lib/entities/feed/event/card/card'
import { toEvent } from '$lib/entities/feed/event/model/mapper'
import { m } from '$lib/paraglide/messages'
import { resolveMessage } from '$lib/ui/i18n/message'
import { groupEvents } from '@grnyte/shared/entities/feed/event/grouping'
import { KINDS, KINDS_SQL } from '@grnyte/shared/entities/feed/event/read/kinds.fixture'
import { cardsOf, windowParameters, type WindowRow } from '@grnyte/shared/entities/feed/event/read/window'
import { appSchema } from '@grnyte/shared/powersync/schema'
import { EVENT_WINDOW_SQL } from '@grnyte/shared/powersync/sql'
import { PowerSyncDatabase } from '@powersync/node'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { toEventRow } from '../shape/eventRows'

let dir: string
let db: PowerSyncDatabase

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'grnyte-kinds-'))
  db = new PowerSyncDatabase({
    database: { dbFilename: 'kinds.sqlite', dbLocation: dir, implementation: { type: 'node:sqlite' } },
    schema: appSchema,
  })
  await db.waitForReady()
  for (const statement of KINDS_SQL) await db.execute(statement)
})

afterAll(async () => {
  await db?.close()
  rmSync(dir, { force: true, recursive: true })
})

// The native app reads the same rows and expects the same sentences (`apps/native/src/feed/data/event.test.ts`).
it('says for each kind of event what the fixture holds', async () => {
  const rows = await db.getAll<WindowRow>(EVENT_WINDOW_SQL, windowParameters({ limit: 50 }))
  const said = groupEvents(cardsOf(rows).map((card) => toEvent(toEventRow(card), [], true))).map((group) => {
    const { actor, climberName = '', entityName, headline } = eventCard(group, 1)
    const names = { actor: actor.name, climber: climberName, name: entityName ?? m.common_unnamed() }
    return resolveMessage(headline.key, { ...headline.params, ...names })
  })
  expect(said).toEqual(KINDS.map(({ sentence }) => sentence))
})
