import { matchScore } from '@grnyte/shared/map/explore/score'
import { matchesText } from '@grnyte/shared/powersync/text'

// The pattern is ?1 in each. The map's reads follow the route filter, which results must not.
const FOUND = (row: string) => `(${row}.name like ?1 escape '\\' or ${row}.description like ?1 escape '\\')`

export const AREAS_SQL = `select a.nid as id, a.name, a.description, a.type, a.region_fk as regionFk,
    (select p.name from areas p where p.nid = a.parent_fk) as parent
  from areas a where ${FOUND('a')}`

export const BLOCKS_SQL = `select b.nid as id, b.name, b.description, b."order", b.region_fk as regionFk,
    (select a.name from areas a where a.nid = b.area_fk) as area
  from blocks b where ${FOUND('b')}`

export const ROUTES_SQL = `select r.nid as id, r.name, r.description, r.block_fk as blockFk, r.user_grade_fk as gradeFk,
    r.user_rating as rating, r.region_fk as regionFk,
    (select json_object('name', b.name, 'order', b."order",
        'area', (select a.name from areas a where a.nid = b.area_fk))
      from blocks b where b.nid = r.block_fk) as block
  from routes r where ${FOUND('r')}`

export const REGIONS_SQL = 'select nid, name from regions'

export interface Result {
  /** A route's block. */
  blockFk?: null | number
  gradeFk?: null | number
  id: number
  kind: 'area' | 'block' | 'route' | 'sector'
  /** As stored for a route, which may have none. A block without one is numbered. */
  name: null | string
  rating?: null | number
  score: number
  /** What it lies in, outermost first. */
  where: string
}

/** The answers of the reads above. */
export interface Rows {
  areas: readonly (Text & { parent: null | string; type: string })[]
  blocks: readonly (Text & { area: null | string; order: null | number })[]
  regions: readonly { name: string; nid: number }[]
  routes: readonly (Text & {
    block: null | string
    blockFk: null | number
    gradeFk: null | number
    rating: null | number
  })[]
}

interface Text {
  description: null | string
  id: number
  name: null | string
  regionFk: number
}

/** A search as a LIKE pattern. SQLite folds only ASCII, so other letters match anything: that finds too much, never
 *  too little, and {@link resultsOf} decides. */
export const likeOf = (search: string): string =>
  `%${search
    .trim()
    .replace(/[\\%_]/g, '\\$&')
    .replace(/[^\0-\x7f]+/g, '%')}%`

/** A sector is an area. */
const RANK = { area: 0, block: 1, route: 2, sector: 0 }
const rank = ({ kind }: Result) => RANK[kind]

const sorted = ({ name, rating }: Result) => ({ name: name ?? '', rating: rating ?? 0 })

/** The marker a result opens, as the map keys it: a route goes by its block. */
export function placeKey({ blockFk, id, kind }: Result): string | undefined {
  if (kind === 'route') return blockFk == null ? undefined : `block-${blockFk}`
  return `${kind === 'block' ? 'block' : 'area'}-${id}`
}

/** The rows that match, best first: by how well the name matches, then areas, blocks and routes, then the better rated
 *  route, the shorter name and the alphabet. `word` names a block without a name. */
export function resultsOf(typed: string, { areas, blocks, regions, routes }: Rows, word: string): Result[] {
  const search = typed.trim()
  if (search === '') return []
  const matches = matchesText({ content: search })
  const several = regions.length > 1
  const where = (regionFk: number, ...names: (null | string | undefined)[]) =>
    [several ? regions.find(({ nid }) => nid === regionFk)?.name : null, ...names].filter(Boolean).join(', ')
  const numbered = (name: null | string | undefined, order: null | number | undefined) =>
    name || `${word} ${(order ?? 0) + 1}`
  const scored = <Row extends Text>(row: Row) => ({
    id: row.id,
    name: row.name,
    score: matchScore(row.name ?? '', search),
  })

  const found: Result[] = [
    ...areas.filter(matches).map((row): Result => ({
      ...scored(row),
      kind: row.type === 'sector' ? 'sector' : 'area',
      where: where(row.regionFk, row.parent),
    })),
    ...blocks.filter(matches).map((row): Result => ({
      ...scored(row),
      kind: 'block',
      name: numbered(row.name, row.order),
      where: where(row.regionFk, row.area),
    })),
    ...routes.filter(matches).map((row): Result => {
      const block =
        row.block == null ? null : (JSON.parse(row.block) as { area?: string; name?: string; order?: number })
      return {
        ...scored(row),
        blockFk: row.blockFk,
        gradeFk: row.gradeFk,
        kind: 'route',
        rating: row.rating,
        where: where(row.regionFk, block?.area, block && numbered(block.name, block.order)),
      }
    }),
  ]
  return found.sort(byRelevance)
}

/** What the list shows for the text in the field and the last whole answer, which stays until the next one is there. An
 *  empty one says "nothing found" only once the device holds everything, and is none if it was for the empty field. */
export function stateOf(
  typed: string,
  answer: undefined | { results: readonly Result[]; search: string },
  synced: boolean,
): 'none' | 'recents' | 'results' | 'syncing' | 'waiting' {
  if (typed.trim() === '') return 'recents'
  if (answer == null || answer.search === '') return 'waiting'
  if (answer.results.length > 0) return 'results'
  return synced ? 'none' : 'syncing'
}

// One for all: `localeCompare` builds its own on every call, which takes seconds over thousands of rows on a phone.
const ALPHABET = new Intl.Collator()

function byRelevance(a: Result, b: Result): number {
  const [left, right] = [sorted(a), sorted(b)]
  return (
    b.score - a.score ||
    rank(a) - rank(b) ||
    right.rating - left.rating ||
    left.name.length - right.name.length ||
    ALPHABET.compare(left.name, right.name)
  )
}
