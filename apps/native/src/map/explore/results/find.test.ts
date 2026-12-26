import type { PowerSyncDatabase } from '@powersync/node'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { deviceDatabase } from '../../../sync/deviceDatabase.harness'
import { AREAS_SQL, BLOCKS_SQL, likeOf, placeKey, REGIONS_SQL, resultsOf, ROUTES_SQL, stateOf, type Rows } from './find'

let db: PowerSyncDatabase
let remove: () => Promise<void>

/** What the hook does: the three reads with the search's pattern, then the rules. */
async function find(search: string) {
  const like = [likeOf(search)]
  const rows: Rows = {
    areas: await db.getAll(AREAS_SQL, like),
    blocks: await db.getAll(BLOCKS_SQL, like),
    regions: await db.getAll(REGIONS_SQL),
    routes: await db.getAll(ROUTES_SQL, like),
  }
  return resultsOf(search, rows, 'Block')
}
const names = async (search: string) => (await find(search)).map(({ kind, name }) => `${kind} ${name}`)

// Three kinds in one region: names in two cases, letters outside ASCII, and the characters LIKE reads as wildcards.
const SEED = [
  `insert into regions (id, nid, name) values ('g1', 1, 'Ticino')`,
  `insert into areas (id, nid, name, description, type, parent_fk, region_fk) values
    ('a1', 1, 'Chironico', '', 'area', null, 1), ('a2', 2, 'Egg', 'Übung macht den Meister', 'sector', 1, 1),
    ('a3', 3, 'Paese', '100% sun', 'sector', 1, 1)`,
  `insert into blocks (id, nid, name, description, area_fk, "order", region_fk) values
    ('b1', 1, 'Egg', '', 3, 0, 1), ('b2', 2, null, 'left of Egg', 3, 1, 1), ('b3', 3, 'Über', '', 2, 0, 1)`,
  `insert into routes (id, nid, name, description, block_fk, user_grade_fk, user_rating, region_fk) values
    ('r1', 1, 'Egg Dyno', '', 1, 12, 1, 1), ('r2', 2, 'Egg Dyno Sit', '', 1, 14, 3, 1),
    ('r3', 3, null, 'the egg arete', 2, null, null, 1), ('r4', 4, 'Legging', '', 3, 9, 2, 1),
    ('r5', 5, 'a_b', '', 3, 5, null, 1), ('r6', 6, 'axb', '', 3, 5, null, 1)`,
]

beforeEach(async () => {
  ;({ db, remove } = await deviceDatabase(SEED))
})

afterEach(() => remove())

describe('resultsOf', () => {
  it('finds each kind by name and by description, whatever the case', async () => {
    expect(await names('EGG')).toEqual([
      'sector Egg',
      'block Egg',
      'route Egg Dyno Sit',
      'route Egg Dyno',
      'route Legging',
      'block Block 2',
      'route null',
    ])
  })

  it('orders an exact name, then its start, then a word, then its inside, then the description', async () => {
    expect((await find('egg')).map(({ score }) => score)).toEqual([100, 100, 80, 80, 40, 0, 0])
  })

  it('puts an exact name before a better rated one that only starts with it', async () => {
    expect(await names('egg dyno')).toEqual(['route Egg Dyno', 'route Egg Dyno Sit'])
  })

  it('puts the better rated route first among equals, then the shorter name, then the alphabet', async () => {
    await db.execute(`insert into routes (id, nid, name, description, block_fk, region_fk) values ('r7', 7, 'Leg', '', 3, 1),
      ('r8', 8, 'Legs', '', 3, 1), ('r9', 9, 'Lego', '', 3, 1)`)
    expect(await names('le')).toEqual(['route Legging', 'route Leg', 'route Lego', 'route Legs', 'block Block 2'])
  })

  it('folds letters outside ASCII, which SQLite does not', async () => {
    expect(await names('über')).toEqual(['block Über'])
    expect(await names('ÜBUNG')).toEqual(['sector Egg'])
    expect(await names('ü')).toEqual(['block Über', 'sector Egg'])
  })

  it('takes % and _ as plain characters', async () => {
    expect(await names('a_b')).toEqual(['route a_b'])
    expect(await names('100%')).toEqual(['sector Paese'])
    expect(await names('%')).toEqual(['sector Paese'])
  })

  it('finds nothing for an empty search', async () => {
    expect(await find('  ')).toEqual([])
  })

  it('tells a sector from an area and says where each is', async () => {
    expect((await find('chironico')).map(({ kind, where }) => [kind, where])).toEqual([['area', '']])
    expect((await find('paese')).map(({ kind, where }) => [kind, where])).toEqual([['sector', 'Chironico']])
    const [, block, sit] = await find('egg')
    expect(block).toMatchObject({ id: 1, kind: 'block', where: 'Paese' })
    expect(sit).toMatchObject({ blockFk: 1, gradeFk: 14, id: 2, kind: 'route', rating: 3, where: 'Paese, Egg' })
    expect((await find('arete'))[0]).toMatchObject({ name: null, where: 'Paese, Block 2' })
  })

  it('puts the region in front once there are several', async () => {
    await db.execute(`insert into regions (id, nid, name) values ('g2', 2, 'Bleau')`)
    expect((await find('paese'))[0].where).toBe('Ticino, Chironico')
    expect((await find('chironico'))[0].where).toBe('Ticino')
  })
})

describe('stateOf', () => {
  const egg = { results: [{ id: 1, kind: 'block' as const, name: 'Egg', score: 100, where: '' }], search: 'egg' }
  const none = { results: [], search: 'egg' }

  it('shows the recent searches while the field is empty', () => {
    expect(stateOf(' ', egg, true)).toBe('recents')
  })

  it('waits for the first answer', () => {
    expect(stateOf('egg', undefined, true)).toBe('waiting')
  })

  it('keeps the rows of the answer before while the next is read', () => {
    expect(stateOf('eggs', egg, true)).toBe('results')
  })

  it('keeps an empty answer too while the next is read, but not the one to the empty field', () => {
    expect(stateOf('eggs', none, true)).toBe('none')
    expect(stateOf('e', { results: [], search: '' }, true)).toBe('waiting')
  })

  it('says nothing was found only once the device has everything', () => {
    expect(stateOf('egg', none, false)).toBe('syncing')
    expect(stateOf(' egg ', none, true)).toBe('none')
  })
})

it('names the marker of each kind, a route by its block', async () => {
  expect((await find('egg')).map(placeKey)).toEqual([
    'area-2',
    'block-1',
    'block-1',
    'block-1',
    'block-3',
    'block-2',
    'block-2',
  ])
  expect(placeKey({ blockFk: null, id: 1, kind: 'route', name: null, score: 0, where: '' })).toBeUndefined()
})

it('lists a sector before a block of the same score, whatever their names', () => {
  const text = { description: null, regionFk: 1 }
  const found = resultsOf(
    'egg',
    {
      areas: [{ ...text, id: 1, name: 'Eggenberg', parent: null, type: 'sector' }],
      blocks: [{ ...text, area: null, id: 2, name: 'Egger', order: 0 }],
      regions: [{ name: 'One', nid: 1 }],
      routes: [],
    },
    'Block',
  )
  expect(found.map(({ kind }) => kind)).toEqual(['sector', 'block'])
})
