import { useState } from 'react'
import { keyOf, type Crumb, type PickerItem } from './item'
import type { PlacePickerProps } from './PlacePicker'

interface Place extends Pick<PickerItem, 'id' | 'kind' | 'reason' | 'title'> {
  /** The key of what it lies in. */
  in: string
}

const REGION: Crumb = { id: null, kind: 'region', label: 'Nordwald' }

const PLACES: Place[] = [
  { id: 1, in: 'region', kind: 'area', title: 'Upper valley' },
  { id: 2, in: 'region', kind: 'area', title: 'Lower valley' },
  { id: 3, in: 'region', kind: 'area', title: 'Old quarry' },
  { id: 4, in: 'area-1', kind: 'sector', title: 'Moss Wall' },
  { id: 5, in: 'area-1', kind: 'sector', title: 'Behind the waterfall' },
  { id: 6, in: 'area-1', kind: 'sector', reason: 'It’s already here', title: 'Sunny side' },
  { id: 7, in: 'area-1', kind: 'sector', reason: 'A sector can’t hold areas', title: 'Fern gully' },
  // The same number as its sector: two levels all the same.
  { id: 4, in: 'area-4', kind: 'block', title: 'Slab 4' },
  { id: 8, in: 'area-4', kind: 'block', title: 'Moss Roof' },
  { id: 9, in: 'area-4', kind: 'block', title: 'The long one with a name that takes more than one line on a phone' },
  { id: 10, in: 'area-2', kind: 'sector', title: 'Mill' },
]

const opens = ({ kind }: Place) => kind !== 'block'
const crumbOf = ({ id, kind, title }: Place): Crumb => ({ id, kind, label: title })
const placeOf = (key: string) => PLACES.find((place) => keyOf(place) === key && opens(place))

/** The path down to a place, itself included. */
function pathTo(place: Place | undefined): Crumb[] {
  return place ? [...pathTo(placeOf(place.in)), crumbOf(place)] : [REGION]
}

const itemOf = (place: Place, crumbs?: string[]): PickerItem => ({
  crumbs,
  id: place.id,
  kind: place.kind,
  openable: opens(place) && !place.reason,
  reason: place.reason,
  title: place.title,
})

/** The path to "Moss Wall", three levels deep. */
export const DEEP = pathTo(PLACES[3])

/** More rows than a list should draw at once. */
export const MANY: PickerItem[] = Array.from({ length: 500 }, (_, index) => ({
  id: index + 100,
  kind: 'block',
  title: `Block ${index + 1}`,
}))

interface Start {
  path?: Crumb[]
  query?: string
}

/** A small guidebook to walk through: what a screen that uses the picker does with its own data. */
export function useDemo({ path: first = [REGION], query: asked = '' }: Start = {}) {
  const [path, setPath] = useState(first)
  const [query, setQuery] = useState(asked)
  const [picked, setPicked] = useState<string>()
  const here = keyOf(path[path.length - 1] ?? REGION)
  const text = query.trim().toLowerCase()
  const items =
    text === ''
      ? PLACES.filter((place) => place.in === here).map((place) => itemOf(place))
      : PLACES.filter(({ title }) => title.toLowerCase().includes(text)).map((place) =>
          itemOf(
            place,
            pathTo(placeOf(place.in)).map(({ label }) => label),
          ),
        )
  const props = {
    emptyLabel: 'Nothing here yet',
    items,
    onJump: (crumb) => setPath(path.slice(0, path.findIndex((part) => keyOf(part) === keyOf(crumb)) + 1)),
    onOpen: (item) => {
      setPath(pathTo(placeOf(keyOf(item))))
      setQuery('')
    },
    onPick: ({ title }) => setPicked(title),
    onSearch: setQuery,
    path,
    placeholder: 'Search areas and sectors',
    query,
    settled: true,
  } satisfies PlacePickerProps
  return { picked, props, setPath }
}
