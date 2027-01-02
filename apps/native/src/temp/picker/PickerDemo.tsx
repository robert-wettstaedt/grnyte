import { useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { getLocale } from '../../paraglide/runtime'
import { keyOf, type Crumb, type PickerItem } from '../../picker/item'
import { PlacePicker } from '../../picker/PlacePicker'
import { inLevel, matching, type RegionPlace } from '../../picker/region/places'
import { useRegionPlaces } from '../../picker/region/useRegionPlaces'
import { useBarInset } from '../../shell/barInset'

// Temporary: the picker in the app over the first region here, until move brings its screen (#1995 deletes it with its route).

const NO_REGION = { name: '', nid: 0 }

const itemOf = ({ id, kind, name }: RegionPlace, crumbs?: string[]): PickerItem => ({
  crumbs,
  id,
  kind,
  openable: kind !== 'block',
  title: name,
})

export function PickerDemo() {
  // `?query=moss` opens it with a search, as a screen that comes back to one.
  const { query: asked = '' } = useLocalSearchParams<{ query?: string }>()
  const region = useQuery<typeof NO_REGION>('select nid, name from regions order by nid limit 1').data[0] ?? NO_REGION
  const { places, settled } = useRegionPlaces(region.nid)
  const [below, setBelow] = useState<Crumb[]>([])
  const [query, setQuery] = useState(asked)
  const [picked, setPicked] = useState<string>()
  const path: Crumb[] = [{ id: null, kind: 'region', label: region.name }, ...below]
  const items =
    query.trim() === ''
      ? inLevel(places, below.at(-1)?.id ?? null, getLocale()).map((place) => itemOf(place))
      : matching(places, query, getLocale()).map((place) =>
          itemOf(
            place,
            place.above.map(({ label }) => label),
          ),
        )
  const open = (item: PickerItem) => {
    const place = places.find((one) => keyOf(one) === keyOf(item))
    if (place) setBelow([...place.above, { id: place.id, kind: place.kind, label: place.name }])
    setQuery('')
  }
  return (
    <View style={{ flex: 1, paddingBottom: useBarInset() }}>
      <Stack.Screen options={{ title: picked ?? 'Pick a place' }} />
      <PlacePicker
        emptyLabel="Nothing here yet"
        items={items}
        onJump={(crumb) =>
          setBelow(
            below.slice(
              0,
              path.findIndex((part) => keyOf(part) === keyOf(crumb)),
            ),
          )
        }
        onOpen={open}
        onPick={({ title }) => setPicked(title)}
        onSearch={setQuery}
        path={path}
        placeholder="Search areas and sectors"
        query={query}
        settled={settled}
      />
    </View>
  )
}
