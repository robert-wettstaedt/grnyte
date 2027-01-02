import { canAddArea, canAddBlock } from '@grnyte/shared/entities/guidebook/area/permissions'
import { canAddRoute } from '@grnyte/shared/entities/guidebook/route/permissions'
import type { RegionAccess } from '@grnyte/shared/entities/membership/region/permissions'
import { m } from '../paraglide/messages'
import { keyOf, type Crumb, type PickerItem } from '../picker/item'
import { inLevel, matching, type RegionPlace } from '../picker/region/places'

// What may go where, as the PWA's `MoveSheet` decides it.

/** What moves: one place, or several of one list. `parentId` is the block of routes, the area of anything else, null at
 *  the top level. */
export interface Moving {
  /** In the order of their list. */
  ids: number[]
  kind: 'area' | 'block' | 'route'
  /** Only of one. */
  name?: string
  parentId: null | number
  regionFk: number
  /** The rows' own ids: a number changes with the upload of a place made on this device. */
  uuids: string[]
}

/** Where the open level would put it, or what to do first. */
export type Target = { hint: string } | { id: null | number; label: string; name: string }

interface Level {
  access: readonly RegionAccess[]
  /** The open place. Nothing for the region itself. */
  at: RegionPlace | undefined
  moving: Moving
  places: readonly RegionPlace[]
}

export const placeBy = (places: readonly RegionPlace[], key: string) => places.find((place) => keyOf(place) === key)

const areaBy = (places: readonly RegionPlace[], id: null | number) =>
  id == null ? undefined : placeBy(places, keyOf({ id, kind: 'area' }))

/** The key of the level it opens with, among the siblings: an area's parent, one above a block's sector, a route's sector. */
export function firstLevel({ kind, parentId }: Moving, places: readonly RegionPlace[]): string | undefined {
  const parent =
    kind === 'route' && parentId != null
      ? placeBy(places, keyOf({ id: parentId, kind: 'block' }))
      : areaBy(places, parentId)
  const level = kind === 'area' ? parent : areaBy(places, parent?.parentId ?? null)
  return level && keyOf(level)
}

/** The rows of a level, or the places a search finds. An opened block's routes are not places: the screen reads them. */
export function itemsOf({ access, at, moving, places }: Level, query: string, locale: string): PickerItem[] {
  const searching = query.trim() !== ''
  const rows = searching
    ? matching(places, query, locale).filter(({ kind }) => (kind === 'block') === (moving.kind === 'route'))
    : inLevel(places, at?.id ?? null, locale)
  return rows
    .filter(({ kind }) => kind !== 'block' || moving.kind !== 'area')
    .map((place) => {
      const info = place.kind === 'block' && moving.kind === 'block'
      const reason = info ? undefined : reasonFor(place, moving, access)
      return {
        crumbs: searching ? place.above.map(({ label }) => label) : undefined,
        id: place.id,
        info,
        kind: place.kind,
        openable: !info && reason == null,
        reason,
        title: place.name,
      }
    })
}

/** The path line: the region, the areas above the open place, and that itself. */
export const pathOf = (region: string, at: RegionPlace | undefined): Crumb[] => [
  { id: null, kind: 'region', label: region },
  ...(at ? [...at.above, { id: at.id, kind: at.kind, label: at.name }] : []),
]

export function targetOf({ access, at, moving }: Omit<Level, 'places'>, query: string, region: string): Target {
  if (query.trim() !== '') return { hint: m.moves_openResult() }
  if (moving.kind === 'route' && at?.kind !== 'block') return { hint: m.moves_openBlock() }
  if (moving.kind === 'block' && (at == null || at.type === 'area')) return { hint: m.moves_openSector() }
  if ((at?.id ?? null) === moving.parentId) return { hint: m.moves_reasonCurrent() }
  if (!accepts(at, moving, access)) return { hint: m.moves_reasonNoEdit() }
  return at
    ? { id: at.id, label: m.moves_into({ name: at.name }), name: at.name }
    : { id: null, label: m.moves_topLevel(), name: region }
}

function accepts(at: RegionPlace | undefined, { kind, regionFk }: Moving, access: readonly RegionAccess[]): boolean {
  if (kind === 'route') return canAddRoute(access, { regionFk })
  const area = { regionFk, type: at?.type ?? null }
  return kind === 'area' ? canAddArea(access, area) : canAddBlock(access, area)
}

function reasonFor(place: RegionPlace, moving: Moving, access: readonly RegionAccess[]): string | undefined {
  const { kind, type } = place
  if (moving.kind === 'area') {
    if ([place, ...place.above].some(({ id }) => id != null && moving.ids.includes(id))) return m.moves_reasonSelf()
    return kind === 'sector' ? m.moves_reasonSector() : undefined
  }
  const holds = moving.kind === 'route' ? kind === 'block' : type !== 'area'
  if (!holds) return undefined
  if (place.id === moving.parentId) return m.moves_reasonCurrent()
  return accepts(place, moving, access) ? undefined : m.moves_reasonNoEdit()
}
