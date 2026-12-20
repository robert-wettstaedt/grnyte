import { toAncestors, type AreaAncestor } from '$lib/entities/guidebook/area/model/mapper'
import { toGeolocation } from '$lib/entities/guidebook/attributes/geolocation/model/mapper'
import { toDisplayName } from '$lib/entities/ref/displayName'
import { mintDisplayName, type DisplayName } from '$lib/entities/ref/displayName'
import { m } from '$lib/paraglide/messages'
import type { Locale } from '$lib/paraglide/runtime'
import type { Row } from '$lib/sync/zero/types'
import type { BlockDetail, BlockListItem } from './dto'

/** What `toBlockDetail` reads: satisfied by both the list and the single-block query. */
interface BlockDetailRow extends BlockRow {
  readonly areaFk: number
  readonly createdAt: null | number
  readonly createdBy: null | number
  readonly description: null | string
  readonly geolocation?: Row<'geolocations'> | undefined
  readonly gradeCounts?: null | Readonly<Record<string, number>> | undefined
  readonly topos?: readonly {
    readonly file?:
      | null
      | undefined
      | {
          readonly height?: null | number | undefined
          readonly path: null | string
          readonly width?: null | number | undefined
        }
    readonly id: number
  }[]
  readonly uuid?: null | string
}

interface BlockRow {
  readonly area?: AreaAncestor | undefined
  readonly id: number
  readonly name: string
  readonly order: number
  readonly regionFk: number
}

/**
 * A block's display name: its own, or its position in the area when it has none.
 *
 * Exported because the client mapper is not the only renderer: the push digest builds the
 * same name on the server, and a second copy of the fallback would let a notification read
 * "Block 3" while the screen it links to reads something else. `locale` is explicit for that
 * caller, which renders once per recipient rather than in the reader's own session.
 */
export function blockName(name: string, order: number, locale?: Locale): DisplayName {
  // A block's fallback is its position, not the generic placeholder: "Block 3" locates it in the
  // area, which is what a reader needs from a nameless boulder.
  return mintDisplayName(name, () => `${m.common_block({}, { locale })} ${order + 1}`)
}

export function toBlockDetail(row: BlockDetailRow): BlockDetail {
  return {
    ...toBlockListItem(row),
    areaFk: row.areaFk,
    createdAt: row.createdAt == null ? undefined : new Date(row.createdAt),
    createdBy: row.createdBy,
    description: row.description ?? '',
    geolocation: row.geolocation == null ? undefined : toGeolocation(row.geolocation),
    // Only the PowerSync device writes it; Zero's row type has no such column.
    pending: (row as { pending?: boolean | null }).pending === true,
    ...toGradeSummary(row.gradeCounts),
    rawName: row.name,
    topoImages: (row.topos ?? []).flatMap((topo) =>
      topo.file?.path == null
        ? []
        : [
            {
              height: topo.file.height ?? undefined,
              id: topo.id,
              path: topo.file.path,
              width: topo.file.width ?? undefined,
            },
          ],
    ),
    uuid: row.uuid ?? '',
  }
}

export function toBlockListItem(row: BlockRow): BlockListItem {
  // `toAncestors` returns only the ancestors above the block's immediate area, so
  // append that immediate area to get the full containment chain (e.g. [area, sector]).
  const areas = toAncestors(row.area)
  if (row.area != null) {
    areas.push({
      areas: [],
      id: row.area.id,
      name: toDisplayName(row.area.name),
      type: row.area.type ?? 'area',
    })
  }

  return {
    areas,
    id: row.id,
    name: blockName(row.name, row.order),
    order: row.order,
    regionFk: row.regionFk,
  }
}

/** `blocks.grade_counts` as the map draws it: graded routes per grade id for the donut, and every live route,
 *  ungraded too, for the count. */
export function toGradeSummary(counts: null | Readonly<Record<string, number>> | undefined): {
  gradeCounts: Map<number, number>
  routeCount: number
} {
  const gradeCounts = new Map<number, number>()
  let routeCount = 0
  for (const [key, n] of Object.entries(counts ?? {})) {
    routeCount += n
    if (key !== 'none') gradeCounts.set(Number(key), n)
  }
  return { gradeCounts, routeCount }
}
