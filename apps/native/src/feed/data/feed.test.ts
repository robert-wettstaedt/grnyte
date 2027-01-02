import type { WindowRow } from '@grnyte/shared/entities/feed/event/read/window'
import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, describe, expect, it } from 'vitest'
import { deviceDatabase } from '../../sync/deviceDatabase.harness'
import {
  arrivalsParameters,
  arrived,
  EVERYTHING,
  FEED_SQL,
  feedState,
  isFirstLook,
  isOutrun,
  newestOf,
  pageOf,
  pageParameters,
} from './feed'

const ANSWERED = { answered: true, failed: false }
const WAITING = { answered: false, failed: false }
const FAILED = { answered: false, failed: true }
const card = (nid: number): WindowRow => ({
  card: JSON.stringify({ created_at: new Date(nid * 1000).toISOString(), nid }),
  horizon_ms: null,
  horizon_nid: null,
})
const rows = (count: number) => Array.from({ length: count }, (_, index) => card(count - index))
const NOTHING: WindowRow = { card: null, horizon_ms: null, horizon_nid: null }
const CUT: WindowRow = { ...card(1), horizon_ms: 1000, horizon_nid: 1 }

describe('feedState', () => {
  it('shows what is stored, also while it is still being confirmed or read again', () => {
    expect(feedState({ ...WAITING, data: rows(1) }, 'arriving')).toBe('shown')
    expect(feedState({ ...ANSWERED, data: rows(1) }, 'unanswered')).toBe('shown')
  })

  it('is empty only once everything has arrived', () => {
    expect(feedState({ ...ANSWERED, data: [NOTHING] }, 'answered')).toBe('empty')
    expect(feedState({ ...ANSWERED, data: [NOTHING] }, 'arriving')).toBe('loading')
    expect(feedState({ ...WAITING, data: [NOTHING] }, 'answered')).toBe('loading')
    expect(feedState({ ...ANSWERED, data: [NOTHING] }, 'unanswered')).toBe('notDownloaded')
    expect(feedState({ ...FAILED, data: [] }, 'arriving')).toBe('failed')
  })
})

describe('pageOf', () => {
  it('has more after a full page, and ends with a short one', () => {
    expect(pageOf({ ...ANSWERED, data: rows(50) }, 50, undefined)).toEqual({ cut: false, hasMore: true })
    expect(pageOf({ ...ANSWERED, data: rows(49) }, 50, undefined)).toEqual({ cut: false, hasMore: false })
    expect(pageOf({ ...ANSWERED, data: [CUT] }, 50, undefined)).toEqual({ cut: true, hasMore: false })
  })

  it('has no end while the next page is on its way, though the rows it holds are too few for it', () => {
    expect(pageOf({ ...WAITING, data: [CUT] }, 100, 50)).toEqual({ cut: false, hasMore: true })
  })

  it('keeps what it said while the same page is read again', () => {
    expect(pageOf({ ...WAITING, data: [CUT] }, 50, 50)).toEqual({ cut: true, hasMore: false })
    expect(pageOf({ ...WAITING, data: rows(50) }, 50, 50)).toEqual({ cut: false, hasMore: true })
  })

  it('promises nothing before the first answer', () => {
    expect(pageOf({ ...WAITING, data: [] }, 50, undefined)).toEqual({ cut: false, hasMore: false })
  })
})

describe('arrived', () => {
  const mark = { createdAt: 1000, id: 1 }

  it('counts what is newer than the mark, once that has been asked', () => {
    expect(arrived({ ...ANSWERED, data: rows(3) }, mark)).toHaveLength(3)
    expect(arrived({ ...WAITING, data: rows(3) }, mark)).toEqual([])
    expect(arrived({ ...ANSWERED, data: rows(3) }, undefined)).toEqual([])
    expect(arrived({ ...ANSWERED, data: [NOTHING] }, mark)).toEqual([])
  })
})

describe('isFirstLook', () => {
  const look = { answer: 'answered', away: false, inFront: true, page: { ...ANSWERED, data: rows(1) } } as const

  it('is once the confirmed page is in front and holds something', () => {
    expect(isFirstLook(look)).toBe(true)
    expect(isFirstLook({ ...look, inFront: false })).toBe(false)
    expect(isFirstLook({ ...look, answer: 'arriving' })).toBe(false)
    expect(isFirstLook({ ...look, answer: 'unanswered' })).toBe(false)
    expect(isFirstLook({ ...look, page: { ...ANSWERED, data: [NOTHING] } })).toBe(false)
  })

  it('waits for the read after the last stream synced, not the one before', () => {
    expect(isFirstLook({ ...look, page: { ...WAITING, data: rows(1) } })).toBe(false)
  })

  it('is as well once the reader scrolls down in what is stored, whatever is still on its way', () => {
    const away = { ...look, answer: 'arriving', away: true } as const
    expect(isFirstLook(away)).toBe(true)
    expect(isFirstLook({ ...away, page: { ...WAITING, data: rows(1) } })).toBe(true)
    expect(isFirstLook({ ...away, inFront: false })).toBe(false)
    expect(isFirstLook({ ...away, page: { ...ANSWERED, data: [NOTHING] } })).toBe(false)
  })
})

describe('newestOf', () => {
  const at = (id: number) => ({ createdAt: id * 1000, id })
  const cards = rows(3).map((row) => row.card ?? '')

  it('is the newest of what arrived, else of the list, else what it was', () => {
    expect(newestOf(cards, rows(1), at(1))).toEqual(at(3))
    expect(newestOf([], rows(2), undefined)).toEqual(at(2))
    expect(newestOf([], [NOTHING], undefined)).toBeUndefined()
  })

  it('never goes back, though the list still holds the rows up to the mark before', () => {
    const mark = at(5)
    expect(newestOf([], rows(3), mark)).toBe(mark)
    const sameTime = { createdAt: 3000, id: 9 }
    expect(newestOf([], rows(3), sameTime)).toBe(sameTime)
    expect(newestOf([], rows(3), { createdAt: 3000, id: 2 })).toEqual(at(3))
  })
})

describe('on a device', () => {
  let db: PowerSyncDatabase
  let remove: () => Promise<void>
  afterEach(() => remove())

  /** `count` events of a region, one a minute, the first at `from`. */
  const events = (region: number, first: number, count: number, from: string) =>
    `with recursive n(i) as (select 0 union all select i + 1 from n where i < ${count - 1})
      insert into events (id, nid, region_fk, area_fk, verb, feed_recent, created_at)
      select cast(${first} + i as text), ${first} + i, ${region}, 1, 'create', 1,
        strftime('%Y-%m-%dT%H:%M:%SZ', '${from}', '+' || i || ' minutes') from n`
  const seed = async (...sql: string[]) => {
    ;({ db, remove } = await deviceDatabase(sql))
  }
  const read = async (parameters: ReturnType<typeof pageParameters>) => ({
    ...ANSWERED,
    data: await db.getAll<WindowRow>(FEED_SQL, parameters),
  })
  const ids = ({ data }: { data: WindowRow[] }) => data.flatMap((row) => (row.card ? [JSON.parse(row.card).nid] : []))

  it('reads a page, the next one, and keeps what arrives after the mark apart until it is taken in', async () => {
    await seed(events(1, 1, 60, '2026-12-01T10:00:00Z'))
    const page = await read(pageParameters(EVERYTHING, 50, undefined))
    expect(ids(page)).toEqual(Array.from({ length: 50 }, (_, index) => 60 - index))
    expect(pageOf(page, 50, undefined).hasMore).toBe(true)
    const mark = newestOf([], page.data, undefined)
    expect(mark).toEqual({ createdAt: Date.parse('2026-12-01T10:59:00Z'), id: 60 })

    await db.execute(events(1, 90, 2, '2026-12-02T10:00:00Z'))
    expect(ids(await read(pageParameters(EVERYTHING, 50, mark)))).toEqual(ids(page))
    const news = arrived(await read(arrivalsParameters(EVERYTHING, mark)), mark)
    expect(news).toHaveLength(2)

    const next = newestOf(news, page.data, mark)
    expect(next?.id).toBe(91)
    expect(ids(await read(pageParameters(EVERYTHING, 50, next))).slice(0, 3)).toEqual([91, 90, 60])
    expect(arrived(await read(arrivalsParameters(EVERYTHING, next)), next)).toEqual([])

    const whole = await read(pageParameters(EVERYTHING, 100, next))
    expect(ids(whole)).toHaveLength(62)
    expect(pageOf(whole, 100, undefined)).toEqual({ cut: false, hasMore: false })
  })

  it('asks for nothing newer before there is a mark', async () => {
    await seed(events(1, 1, 3, '2026-12-01T10:00:00Z'))
    expect(ids(await read(arrivalsParameters(EVERYTHING, undefined)))).toEqual([])
  })

  it('ends where a full region ends, because below it that one may have events the device lacks', async () => {
    await seed(events(1, 1, 100, '2026-12-01T10:00:00Z'), events(2, 500, 1, '2026-11-01T10:00:00Z'))
    const page = await read(pageParameters(EVERYTHING, 150, undefined))
    expect(ids(page)).toHaveLength(100)
    expect(ids(page)).not.toContain(500)
    expect(pageOf(page, 150, undefined)).toEqual({ cut: true, hasMore: false })
  })
  it('is outrun once so much newer arrived that nothing up to the mark can show any more', async () => {
    await seed(events(1, 1, 20, '2026-12-01T10:00:00Z'))
    const mark = newestOf([], (await read(pageParameters(EVERYTHING, 50, undefined))).data, undefined)
    const both = async () => ({
      arrivals: await read(arrivalsParameters(EVERYTHING, mark)),
      page: await read(pageParameters(EVERYTHING, 50, mark)),
    })
    expect(isOutrun({ ...(await both()), inFront: true, mark })).toBe(false)

    await db.execute(events(1, 100, 100, '2026-12-05T10:00:00Z'))
    const after = await both()
    expect(ids(after.page)).toEqual([])
    expect(isOutrun({ ...after, inFront: true, mark })).toBe(true)
    // Unseen it stays new: the mark is saved, and the server sends no word about what it covers.
    expect(isOutrun({ ...after, inFront: false, mark })).toBe(false)
    expect(isOutrun({ ...after, inFront: true, mark, page: { ...after.page, answered: false } })).toBe(false)
  })
})
