import { collections } from '$lib/sync/powersync/live/collections'
import { psResource, sqlResource, treeList } from '$lib/sync/powersync/live/resource.svelte'
import { holdWhileDeleting } from '$lib/sync/resource/deleting.svelte'
import { byNameOrder, sortByName } from '$lib/ui/i18n/collator'
import { json, toZeroRow, unwrapParents } from '@grnyte/shared/powersync/rows'
import { ANY_AREA_SQL, AREA_MAP_SQL } from '@grnyte/shared/powersync/sql'
import { eq, ilike, inArray, isNull, toArray, type InitialQueryBuilder } from '@tanstack/db'
import { toAreaDetail, type AreaDetailRow } from './mapper'

export interface AreaListFilter {
  content?: string
  /** Restrict to these area ids (e.g. hydrating a favorites list). */
  id?: number | number[]
  /** Cap the result set (e.g. a search preview). */
  limit?: number
  /** Parent area id; `null` filters to top-level areas (no parent), omitted means no filter. */
  parentFk?: null | number
  /** Find areas whose description references the given `!type:id!` token (backlinks). */
  references?: string
  /** Newest first; by name otherwise. */
  sort?: 'createdAt'
}

type MapAreaRow = Record<string, unknown> & { name: null | string; nid: number; parent: null | string; parking: string }
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- the builder's ref types do not survive a helper
type Ref = any

// `areaTrees` takes an untyped builder, so its rows are asserted here.
type SyncedArea = { description?: null | string; name?: null | string; parent: Ref[]; parking: object[] }

/** Whether the reader's regions hold any area, for the empty-region state: one row, not the whole map list. */
export function anyArea() {
  return sqlResource(
    () => ANY_AREA_SQL,
    () => [],
    (rows: { found: number }[]) => rows,
    () => 'map',
  )
}

/** The area chain a breadcrumb reads, each `parent` a one-row array for `unwrapParents`. */
export function areaChain(q: InitialQueryBuilder, fk: Ref, depth: number): Ref {
  return toArray(
    q
      .from({ a: collections().areas })
      .where(({ a }) => eq(a.nid, fk))
      .select(({ a }) => ({
        id: a.nid,
        name: a.name,
        ...(depth > 0 ? { parent: areaChain(q, a.parent_fk, depth - 1) } : {}),
        type: a.type,
      })),
  )
}

export function areaDetail(id: () => number) {
  const area = psResource(
    (q) =>
      areaTrees(
        q,
        q.from({ a: collections().areas }).where(({ a }) => eq(a.nid, id())),
        2,
      ),
    [id],
    (rows) => {
      const row = (rows as SyncedArea[])[0]
      return row == null ? undefined : toAreaDetail(toAreaRow(row))
    },
    'map',
  )
  return holdWhileDeleting(area, 'areas', id)
}

/** Areas with their parent chain and parking. A text match or a cap reads only the hits' trees (`treeList`). */
export function areaList(filter: () => AreaListFilter = () => ({}), opts?: { enabled?: () => boolean }) {
  return treeList(
    filter,
    {
      byIds: (q, ids) => q.from({ a: collections().areas }).where(({ a }) => inArray(a.nid, ids)),
      rows: (q, { id, parentFk, references, sort }) => {
        let query = q.from({ a: collections().areas })
        if (id != null) query = query.where(({ a }) => inArray(a.nid, [id].flat()))
        // A backlink token is fixed per page, so it narrows the query rather than the selection.
        if (references != null) query = query.where(({ a }) => ilike(a.description, `%${references}%`))
        if (parentFk !== undefined) {
          query = query.where(({ a }) => (parentFk === null ? isNull(a.parent_fk) : eq(a.parent_fk, parentFk)))
        }
        query =
          sort === 'createdAt'
            ? query.orderBy(({ a }) => a.created_at, 'desc')
            : query.orderBy(({ a }) => a.name, byNameOrder())
        return query.orderBy(({ a }) => a.nid, 'asc')
      },
      stream: 'map',
      toItem: (row: SyncedArea) => toAreaDetail(toAreaRow(row)),
      trees: (q, rows) => areaTrees(q, rows, 1),
    },
    opts,
  )
}

/** Every area in your regions with two levels of parents and its parking, for the map and the pickers. Raw SQL:
 *  a live query building that tree per area held the map's first draw back by about 1.5 s at 4x throttle. */
export function areaMapList(opts?: { enabled?: () => boolean }) {
  return sqlResource(
    () => AREA_MAP_SQL,
    () => [],
    // Sorted here: SQLite orders names by bytes, every other list by the reader's language.
    (rows: MapAreaRow[]) => sortByName(rows, (row) => row.nid).map(toMapArea),
    () => 'map',
    { ...opts, shared: true },
  )
}

/** A synced area with its parent chain and parking, as `toAreaDetail` reads it. */
export function toAreaRow(row: SyncedArea): AreaDetailRow {
  return {
    ...toZeroRow<AreaDetailRow>('areas', row),
    parent: unwrapParents(row.parent[0]) as AreaDetailRow['parent'],
    parkingLocations: row.parking.map((g) => toZeroRow<AreaDetailRow['parkingLocations'][number]>('geolocations', g)),
  }
}

/** An `AREA_MAP_SQL` row as `toAreaDetail` reads it. */
export function toMapArea(row: MapAreaRow) {
  return toAreaDetail({
    ...toZeroRow<AreaDetailRow>('areas', row),
    parent: json<AreaDetailRow['parent']>(row.parent) ?? undefined,
    parkingLocations: (json<object[]>(row.parking) ?? []).map((g) =>
      toZeroRow<AreaDetailRow['parkingLocations'][number]>('geolocations', g),
    ),
  })
}

/** Nothing to wait for: a PowerSync write resolves only once its result is on the device (`catchUp`). */
export function waitForArea(_id: number, _timeoutMs?: number): Promise<void> {
  return Promise.resolve()
}

/** Areas with `depth + 1` levels of parents and their parking, as Zero's area queries nested them. */
function areaTrees(q: InitialQueryBuilder, query: Ref, depth: number) {
  return query.select(({ a }: Ref) => ({
    ...a,
    parent: areaChain(q, a.parent_fk, depth),
    parking: toArray(
      q
        .from({ g: collections().geolocations })
        .where(({ g }) => eq(g.area_fk, a.nid))
        .orderBy(({ g }) => g.nid, 'asc'),
    ),
  }))
}
