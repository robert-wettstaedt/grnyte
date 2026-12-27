import { useQuery } from '@powersync/react'
import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useHeaderHeight } from 'expo-router/react-navigation'
import { usePlacesOpen } from '../../../../map/place/places'
import { HALF } from '../../../../map/place/surface'
import { BarTitle } from '../../../../media/viewer/bar/BarTitle'
import { m } from '../../../../paraglide/messages'
import { useGradeOf } from '../../../../settings/useGradeOf'
import { blockToposQuery, foundOf, type BlockToposRow } from '../../../../topo/data/topoQuery'
import { useSettled } from '../../../../topo/data/useSettled'
import { TopoViewer } from '../../../../topo/viewer/TopoViewer'
import { notYet } from '../../../../ui/notYet'

/** A topo of a block. `?route=<id>` marks that route's line. */
export default function Topo() {
  const { id, route, topoId } = useLocalSearchParams<{ id: string; route?: string; topoId: string }>()
  const { parameters, sql } = blockToposQuery(Number(id), m.common_block())
  const { data, isLoading } = useQuery<BlockToposRow>(sql, parameters)
  const settled = useSettled()
  const gradeOf = useGradeOf()
  // The system's header lies over the page.
  const top = useHeaderHeight()
  const router = useRouter()
  const places = usePlacesOpen()
  return (
    <TopoViewer
      bar={(title) => <Stack.Screen options={{ headerTitle: title && (() => <BarTitle {...title} />) }} />}
      found={foundOf(data[0], Number(topoId), settled && !isLoading)}
      grade={(gradeFk) => gradeOf(gradeFk) ?? '—'}
      onDetails={() => notYet('route-page')}
      onMap={() => {
        places.open(`block-${Number(id)}`)
        // The sheet of the last place, dragged to full height, would hide the map.
        places.setRest(HALF)
        router.dismissTo('/explore')
      }}
      // On the same screen: a new one would read the block again, and lay out before it knows the photo's shape.
      onTopo={(topo) => router.setParams({ route: undefined, topoId: String(topo) })}
      // No number for no route, which marks nothing.
      route={Number(route)}
      top={top}
      topoId={Number(topoId)}
    />
  )
}
