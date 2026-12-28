import { EVENT_LATEST_ROUTE_SQL } from '@grnyte/shared/powersync/sql'
import Animated from 'react-native-reanimated'
import { useNow } from '../../../i18n/ago'
import { markerKey } from '../../../map/markers/places/places'
import { useShowOnMap } from '../../../map/place/places'
import { openPage } from '../../../pages/onTab'
import { getLocale } from '../../../paraglide/runtime'
import { useRead } from '../../../sync/read/useRead'
import { useSynced } from '../../../sync/read/useSynced'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { ReferencedBy } from './ReferencedBy'
import { REFERENCES_SQL, referencesOf, referencesParameters, type Reference, type ReferenceRow } from './references'
import { CREATED_SQL, updatedOf, updatedText, type CreatedRow } from './updated'
import { UpdatedLine } from './UpdatedLine'

interface Props {
  routeId: number
  /** Whether what stands above it has loaded: until then it moves at once. */
  settled: boolean
}

/** Which places mention a route and who last changed it, live from the device. Nothing until all of it can be true. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function RouteFoot({ routeId, settled }: Props) {
  const { fadeIn, fadeOut, spring } = useLayoutMotion()
  const showOnMap = useShowOnMap()
  const now = useNow()
  const [guidebook, feed, membersSynced] = [useSynced('guidebook'), useSynced('feed'), useSynced('members')]
  const mentions = useRead<ReferenceRow>(REFERENCES_SQL, referencesParameters(routeId), guidebook)
  const latest = useRead<{ card: null | string }>(EVENT_LATEST_ROUTE_SQL, [routeId], feed)
  const created = useRead<CreatedRow>(CREATED_SQL, [routeId], guidebook)
  const references = guidebook && mentions.answered ? referencesOf(mentions.data, getLocale()) : []
  // Not before the rows above it, nor before the events: it would say "Created" first.
  const known = guidebook && feed && latest.answered && created.answered && (mentions.answered || mentions.failed)
  const line = known
    ? updatedOf({ card: latest.data[0]?.card, created: created.data[0], membersSynced, now })
    : undefined
  const layout = settled ? spring : undefined
  const open = ({ id, kind }: Reference) =>
    kind === 'route' ? openPage(`/routes/${id}`) : showOnMap(markerKey(kind, id))
  return (
    <>
      {references.length > 0 && (
        <Animated.View entering={fadeIn} exiting={fadeOut} layout={layout}>
          <ReferencedBy onOpen={open} references={references} />
        </Animated.View>
      )}
      {line && (
        // Another one for another change: it fades over the one before.
        <Animated.View entering={fadeIn} exiting={fadeOut} key={`${line.timestamp} ${line.actor.name}`} layout={layout}>
          <UpdatedLine text={updatedText(line, now)} />
        </Animated.View>
      )}
    </>
  )
}
