import { toGeolocation } from '$lib/entities/guidebook/attributes/geolocation/model/mapper'
import { toDisplayName } from '$lib/entities/ref/displayName'
import { m } from '$lib/paraglide/messages'
import type { Locale } from '$lib/paraglide/runtime'
import type { Row } from '$lib/sync/zero/types'
import type { AreaDetail, AreaListItem } from './dto'

/** Minimal shape of an area node walked when collecting ancestors: satisfied
 * by an area row or any query's `area`/`parent` relation, however deeply nested. */
export interface AreaAncestor {
  readonly id: number
  readonly name: string
  readonly parent?: AreaAncestor | undefined
  // Zero marks this optional (the column carries a DB default), so it can arrive null even
  // though the DB itself is non-null; callers coalesce to 'area'.
  readonly type: 'area' | 'sector' | null
}

/** What `toAreaDetail` reads: satisfied by both the list and the single-area query. */
export interface AreaDetailRow extends AreaAncestor {
  readonly createdAt: null | number
  readonly createdBy: null | number
  readonly description: null | string
  readonly geoPaths: null | readonly string[]
  readonly parentFk: null | number
  readonly parkingLocations: readonly Row<'geolocations'>[]
  readonly regionFk: number
  readonly uuid?: null | string
}

/** The area type as a reader sees it. Here rather than at the badge because the enum is stored
 *  English and untranslated, so rendering it raw showed "Sector" to a German reader. */
export function areaTypeLabel(type: 'area' | 'sector', locale?: Locale): string {
  return type === 'sector' ? m.areas_typeSector({}, { locale }) : m.areas_typeArea({}, { locale })
}

export function toAncestors(row: AreaAncestor | undefined): AreaListItem[] {
  const ancestors: AreaListItem[] = []

  let current = row?.parent
  while (current != null) {
    ancestors.unshift({
      areas: [],
      id: current.id,
      name: toDisplayName(current.name),
      type: current.type,
    })
    current = current.parent
  }

  return ancestors
}

export function toAreaDetail(row: AreaDetailRow): AreaDetail {
  return {
    ...toAreaListItem(row),
    createdAt: row.createdAt == null ? undefined : new Date(row.createdAt),
    createdBy: row.createdBy,
    description: row.description ?? '',
    geoPaths: row.geoPaths == null ? [] : [...row.geoPaths],
    parentFk: row.parentFk ?? undefined,
    parkingLocations: row.parkingLocations.map(toGeolocation),
    // Only the PowerSync device writes it; Zero's row type has no such column.
    pending: (row as { pending?: boolean | null }).pending === true,
    rawName: row.name,
    regionFk: row.regionFk,
    uuid: row.uuid ?? '',
  }
}

export function toAreaListItem(row: AreaAncestor): AreaListItem {
  return {
    areas: toAncestors(row),
    id: row.id,
    name: toDisplayName(row.name),
    type: row.type,
  }
}
