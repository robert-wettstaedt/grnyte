import { createUploader, markPending, replaceRefusal, settle } from '#queue/queue'
import {
  closing,
  db,
  rowEntries as entries,
  log,
  outcomes,
  queueRow as queue,
  queued,
  reopen,
  send,
  sent,
  state,
  type Answer,
} from '#queue/queue.harness'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const ok: Answer = { json: { data: 1 }, ok: true, status: 200 }
const no: Answer = { json: { message: 'nope' }, ok: false, status: 400 }

const refused = vi.fn<NonNullable<Parameters<typeof createUploader>[0]['refused']>>()
const upload = (on = db) => createUploader({ entries, refused, send })(on)
/** What was told, as write id and message. */
const told = () => refused.mock.calls.map(([intent, { message }]) => [intent.id, message ?? null])

beforeEach(() => void refused.mockReset())

it('tells of an edit refused unsent behind a refused one', async () => {
  state.answers = [no]
  const uuid = crypto.randomUUID()
  const [first, second] = [await queue('r.update', { uuid }), await queue('r.update', { uuid })]

  await upload()

  expect(sent).toHaveLength(1)
  expect(told()).toEqual([
    [first, 'nope'],
    [second, null],
  ])
})

it('tells of a write whose create was refused', async () => {
  state.answers = [no]
  const [parent, uuid] = [crypto.randomUUID(), crypto.randomUUID()]
  const [root, child] = [await queue('r.create', { uuid: parent }), await queue('r.create', { parent, uuid })]

  await upload()

  expect(told()).toEqual([
    [root, 'nope'],
    [child, null],
  ])
})

it('tells nothing of a dropped write, and of all that a refused Undo brings back', async () => {
  state.answers = [no]
  const [parent, uuid] = [crypto.randomUUID(), crypto.randomUUID()]
  await queue('r.create', { uuid: parent })
  const child = await queue('r.create', { parent, uuid })
  await queue('r.delete', { uuid: parent })
  await upload()
  expect([sent, told()]).toEqual([[], []])

  const undo = await queue('r.restore', { uuid: parent })
  await upload()

  expect(told()).toEqual([
    [undo, 'nope'],
    [child, null],
  ])
})

it('tells of a write the server failed on three times', async () => {
  state.answers = [{ ok: false, status: 500 }]
  const id = await log('a')
  const uploader = createUploader({ entries, refused, send })
  await expect(uploader(db)).rejects.toThrow()
  await expect(uploader(db)).rejects.toThrow()
  expect(told()).toEqual([])

  await uploader(db)

  expect(told()).toEqual([[id, '{"message":"error_server_title"}']])
})

it('goes on with the next write when the callback throws', async () => {
  state.answers = [no, ok]
  refused.mockImplementation(() => {
    throw new Error('no notification')
  })
  const [first, second] = [await log('a'), await log('b')]

  await upload()

  expect((await outcomes(first, second)).map((outcome) => outcome?.status)).toEqual(['refused', 'applied'])
  expect(await queued()).toBe(0)
})

it('tells of an edit once when the app closes before its upload completes', async () => {
  state.answers = [no]
  const id = await queue('r.update', { uuid: crypto.randomUUID() })
  await expect(upload(closing(db))).rejects.toThrow('closed')

  await upload()

  expect(await queued()).toBe(0)
  expect(told()).toEqual([[id, 'nope']])
})

describe('a refusal the app closed on', () => {
  const uuid = crypto.randomUUID()
  const stored = () => db.getAll('select id, message, cause from write_outcomes order by created_at, id')
  /** Refused by the server, stored, and the app closed before the intent left the queue. */
  const refuseAndClose = async () => {
    state.answers = [no, ok]
    await expect(upload(closing(db))).rejects.toThrow('closed')
  }

  it.each(['r.update', 'r.move', 'r.save'])('keeps its message and is not sent again: %s', async (name) => {
    const id = await queue(name, { uuid })
    await refuseAndClose()

    await upload()

    expect(sent.map((body) => body.id)).toEqual([id])
    expect(await stored()).toEqual([{ cause: null, id, message: 'nope' }])
    expect(told()).toEqual([[id, 'nope']])
    expect(await queued()).toBe(0)
  })

  it('keeps its message and is not sent again: an Undo sent as the create', async () => {
    await queue('r.create', { uuid })
    await queue('r.delete', { uuid })
    await upload()
    const undo = await queue('r.restore', { uuid })
    await refuseAndClose()

    await upload()

    expect(sent.map((body) => [body.id, body.name])).toEqual([[undo, 'r.create']])
    expect(await stored()).toEqual([{ cause: null, id: undo, message: 'nope' }])
  })

  it('stays dismissed', async () => {
    const id = await queue('r.update', { uuid })
    await refuseAndClose()
    await settle(db, id)

    await upload()

    expect(sent).toHaveLength(1)
    expect(await stored()).toEqual([])
  })

  it('holds back an edit queued before it, and lets a corrected one go', async () => {
    const [first, second] = [await queue('r.update', { uuid }), await queue('r.update', { uuid })]
    await refuseAndClose()
    const corrected = await queue('r.update', { uuid })

    await upload()

    expect(sent.map((body) => body.id)).toEqual([first, corrected])
    expect(await db.getAll("select id, cause from write_outcomes where status = 'refused' order by cause")).toEqual([
      { cause: null, id: first },
      { cause: first, id: second },
    ])
  })

  it('is found by the mark a build before the write id was marked left on its subject', async () => {
    const id = await queue('r.update', { uuid })
    await db.execute(
      `insert into queued_rows (id, state, root, name, args, created_at, through) values (?, 'refused', ?, 'r.update', '{}', '2026-12-01', 1)`,
      [`rows:${uuid}`, id],
    )
    await db.execute(
      `insert into write_outcomes (id, name, args, status, message, created_at) values (?, 'r.update', '{}', 'refused', 'nope', '2026-12-01')`,
      [id],
    )

    await upload()

    expect(sent).toEqual([])
    expect(await stored()).toEqual([{ cause: null, id, message: 'nope' }])
  })
})

it('puts what waited on a refusal under the one that replaces it, or under what that one is under', async () => {
  const waiting = async () =>
    Object.fromEntries(
      (await db.getAll<{ cause: null | string; id: string }>('select id, cause from write_outcomes')).map((row) => [
        row.id,
        row.cause,
      ]),
    )
  const store = (id: string, cause: null | string) =>
    db.execute(`insert into write_outcomes (id, cause, status) values (?, ?, 'refused')`, [id, cause])
  await store('old', 'old')
  await store('edit', 'old')
  await store('next', null)
  await store('route', null)
  await store('last', 'route')

  await replaceRefusal(db, 'old', 'next')
  expect(await waiting()).toEqual({ edit: 'next', last: 'route', next: null, route: null })

  await replaceRefusal(db, 'next', 'last')
  expect(await waiting()).toEqual({ edit: 'route', last: 'route', route: null })
})

describe('the rows a refusal left with refused values', () => {
  const uuid = crypto.randomUUID()
  const names = async () =>
    (await db.getAll<{ id: string }>('select id from refused_rows order by id')).map((row) => row.id)
  const route = (pending: null | number) =>
    db.execute('insert or replace into routes (id, nid, pending) values (?, 7, ?)', [uuid, pending])
  const editRoute = () => db.writeTransaction((tx) => markPending(tx, 'routes', 7))

  it.each([
    ['r.update', `rows:${uuid}`],
    ['r.move', `rows:${uuid}`],
    ['r.create', uuid],
  ])('keeps the name of a refused %s, also after a restart', async (name, kept) => {
    state.answers = [no]
    await queue(name, { uuid })
    await upload()
    await reopen()

    expect(await names()).toEqual([kept])
  })

  it('keeps no name of an accepted write', async () => {
    await queue('r.update', { uuid })
    await upload()

    expect(await names()).toEqual([])
  })

  it('keeps the name of an edit refused unsent with the create of its row', async () => {
    state.answers = [no]
    await queue('r.create', { uuid })
    await queue('r.update', { uuid })
    await upload()

    expect(await names()).toEqual([uuid, `rows:${uuid}`].sort())
  })

  it('forgets them once the create is queued again', async () => {
    await db.execute(`insert into refused_rows (id) values (?), (?), ('routes:7')`, [uuid, `rows:${uuid}`])
    await queue('r.create', { uuid })

    expect(await names()).toEqual(['routes:7'])
  })

  it("forgets a row edited on top of the server's copy, by its number and its uuid", async () => {
    await route(null)
    await db.execute(`insert into refused_rows (id) values ('routes:7'), (?), ('routes:8')`, [`routes:${uuid}`])
    await editRoute()

    expect(await names()).toEqual(['routes:8'])
  })

  it('keeps a row edited while its refused values stand', async () => {
    await route(1)
    await db.execute(`insert into refused_rows (id) values ('routes:7')`)
    await editRoute()

    expect(await names()).toEqual(['routes:7'])
  })
})
