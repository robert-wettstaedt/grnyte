import type { MergeKind } from '@grnyte/shared/entities/guidebook/merge/sides'
import { sortByName } from '@grnyte/shared/i18n/collator'
import { matchesText } from '@grnyte/shared/powersync/text'
import { m } from '../../paraglide/messages'
import type { PickerItem } from '../../picker/item'
import { inLevel, matching, type RegionPlace } from '../../picker/region/places'
import type { RegionRoute } from './routes'

interface Region {
  kind: MergeKind
  places: readonly RegionPlace[]
  /** Only read for a route. */
  routes: readonly RegionRoute[]
  source: { id: number; parentId: null | number }
}

/** Who can stay: what is nearby while nothing is searched, else the matches of the region. Never the source itself. */
export function candidates(
  region: Region,
  query: string,
  locale: string,
): { items: PickerItem[]; pinned: PickerItem[] } {
  const searching = query.trim() !== ''
  const list = region.kind === 'routes' ? routesOf(region, query, locale) : placesOf(region, query, locale)
  const rows = list.filter(({ id }) => id !== region.source.id)
  return searching ? { items: rows, pinned: [] } : { items: [], pinned: rows }
}

/** The uuid a picked row is read by. */
export const uuidOf = ({ kind, places, routes }: Region, id: number): string | undefined =>
  (kind === 'routes' ? routes : places.filter((place) => isOf(kind, place))).find((row) => row.id === id)?.uuid

const isOf = (kind: MergeKind, place: RegionPlace) => (place.kind === 'block') === (kind === 'blocks')

function placesOf(region: Region, query: string, locale: string): PickerItem[] {
  const { kind, places, source } = region
  const searching = query.trim() !== ''
  const rows = searching ? matching(places, query, locale) : inLevel(places, source.parentId, locale)
  const reasonOf = kind === 'areas' ? reasonsIn(region) : undefined
  return rows
    .filter((place) => isOf(kind, place))
    .map((place) => ({
      crumbs: searching ? place.above.map(({ label }) => label) : undefined,
      id: place.id,
      kind: place.kind,
      reason: reasonOf?.(place),
      title: place.name,
    }))
}

/** What the server would refuse, too. Once per list: a search runs over every place of the region. */
function reasonsIn({ places, source }: Region) {
  const areas = places.filter(({ kind }) => kind !== 'block')
  // What an area holds once the source has left it: a parent whose only child is the source holds nothing.
  const parents = new Set(areas.filter(({ id }) => id !== source.id).map(({ parentId }) => parentId))
  const holding = (area: RegionPlace | undefined) =>
    area?.type === 'area' && !parents.has(area.id) ? null : area?.type
  const from = holding(areas.find(({ id }) => id === source.id))
  return (place: RegionPlace): string | undefined => {
    if (place.above.some(({ id }) => id === source.id)) return m.merges_reasonInside()
    const into = holding(place)
    return into == null || from == null || into === from ? undefined : m.merges_reasonMixed()
  }
}

/** A route's neighbours are those of its sector, not just of its block. */
function routesOf({ places, routes, source }: Region, query: string, locale: string): PickerItem[] {
  const content = query.trim()
  const matches = matchesText({ content })
  const sector = places.find(({ id, kind }) => kind === 'block' && id === source.parentId)?.parentId
  const shown = routes.filter((route) =>
    content === '' ? sector != null && route.sectorId === sector : matches(route),
  )
  return sortByName(shown, locale, ({ id }) => id).map(({ above, id, name }) => ({
    // Nearby only the block tells two routes apart.
    crumbs: above.map(({ label }) => label).slice(content === '' ? -1 : 0),
    id,
    kind: 'route',
    title: name,
  }))
}
