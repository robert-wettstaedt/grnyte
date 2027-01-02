import { sortByName } from '@grnyte/shared/i18n/collator'
import { matchesText } from '@grnyte/shared/powersync/text'
import { displayName } from '../../sync/refusal'
import type { KindName } from '../../ui/kind/kind'
import type { Crumb } from '../item'

/** The areas and blocks of one region. `id` is the uuid a write names them by, `nid` is negative for one made offline. */
export const REGION_PLACES_SQL = `select id, nid, name, type, parent_fk as parent, null as "order", 0 as block
    from areas where region_fk = ?1
  union all
  select id, nid, name, null, area_fk, "order", 1 from blocks where region_fk = ?1`

export interface RegionPlace {
  /** The areas it lies in, the outermost first. */
  above: Crumb[]
  id: number
  kind: Exclude<KindName, 'route'>
  /** As it is shown. */
  name: string
  order: number
  parentId: null | number
  storedName: string
  /** An area's, null while it holds nothing. */
  type: 'area' | 'sector' | null
  uuid: string
}

export interface RegionPlaceRow {
  block: number
  id: string
  name: null | string
  nid: number
  order: null | number
  parent: null | number
  type: RegionPlace['type']
}

export function regionPlaces(rows: readonly RegionPlaceRow[]): RegionPlace[] {
  const places = rows.map(({ block, id, name, nid, order, parent, type }): RegionPlace => ({
    above: [],
    id: nid,
    kind: block ? 'block' : type === 'sector' ? 'sector' : 'area',
    name: displayName(name, block ? (order ?? 0) : null),
    order: order ?? 0,
    parentId: parent,
    storedName: name ?? '',
    type,
    uuid: id,
  }))
  const areas = new Map(places.filter(({ kind }) => kind !== 'block').map((area) => [area.id, area]))
  for (const place of places) place.above = aboveOf(place, areas)
  return places
}

function aboveOf(place: RegionPlace, areas: ReadonlyMap<number, RegionPlace>): Crumb[] {
  const above: Crumb[] = []
  // Moves that are not confirmed yet can leave two areas in each other.
  const passed = new Set(place.kind === 'block' ? [] : [place.id])
  let id = place.parentId
  while (id != null && !passed.has(id)) {
    passed.add(id)
    const area = areas.get(id)
    if (area == null) break
    above.unshift({ id, kind: area.kind, label: area.name })
    id = area.parentId
  }
  return above
}

const byName = (places: readonly RegionPlace[], locale: string) => sortByName(places, locale, ({ id }) => id)

/** What lies directly in an area, or in the region for null. */
export function inLevel(places: readonly RegionPlace[], parentId: null | number, locale: string): RegionPlace[] {
  const level = places.filter((place) => place.parentId === parentId)
  const blocks = level.filter(({ kind }) => kind === 'block').sort((a, b) => a.order - b.order || a.id - b.id)
  return [
    ...blocks,
    ...byName(
      level.filter(({ kind }) => kind !== 'block'),
      locale,
    ),
  ]
}

/** The places whose shown name holds the text, by name. None for an empty text. */
export function matching(places: readonly RegionPlace[], text: string, locale: string): RegionPlace[] {
  const content = text.trim()
  if (content === '') return []
  const matches = matchesText({ content })
  return byName(
    places.filter(({ name }) => matches({ name })),
    locale,
  )
}
