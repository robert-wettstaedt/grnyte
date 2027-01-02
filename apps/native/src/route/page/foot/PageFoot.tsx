import { EVENT_LATEST_AREA_SQL, EVENT_LATEST_ROUTE_SQL } from '@grnyte/shared/powersync/sql'
import { use } from 'react'
import Animated from 'react-native-reanimated'
import { useNow } from '../../../i18n/ago'
import { markerKey } from '../../../map/markers/places/places'
import { LinkOpeners } from '../../../markdown/LinkOpeners'
import { getLocale } from '../../../paraglide/runtime'
import { useRead } from '../../../sync/read/useRead'
import { useSynced } from '../../../sync/read/useSynced'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { ReferencedBy } from './ReferencedBy'
import { REFERENCES_SQL, referencesOf, referencesParameters, type ReferenceRow, type Subject } from './references'
import { createdSql, updatedOf, updatedText, type CreatedRow } from './updated'
import { UpdatedLine } from './UpdatedLine'

const LATEST_SQL = { areas: EVENT_LATEST_AREA_SQL, routes: EVENT_LATEST_ROUTE_SQL }

/** Which places mention a route or an area and who last changed it, live from the device. Nothing until all of it can
 *  be true. A mention opens as a link in a text does (`LinkOpeners`). */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function PageFoot({ subject }: { subject: Subject }) {
  const to = use(LinkOpeners)
  const { fadeIn, fadeOut, spring } = useLayoutMotion()
  const now = useNow()
  const [guidebook, feed, membersSynced] = [useSynced('guidebook'), useSynced('feed'), useSynced('members')]
  const mentions = useRead<ReferenceRow>(REFERENCES_SQL, referencesParameters(subject), guidebook)
  const latest = useRead<{ card: null | string }>(LATEST_SQL[subject.type], [subject.id], feed)
  const created = useRead<CreatedRow>(createdSql(subject.type), [subject.id], guidebook)
  const references = guidebook && mentions.answered ? referencesOf(mentions.data, getLocale()) : []
  // Not before the rows above it, nor before the events: it would say "Created" first.
  const known = guidebook && feed && latest.answered && created.answered && (mentions.answered || mentions.failed)
  const line = known
    ? updatedOf({ card: latest.data[0]?.card, created: created.data[0], membersSynced, now })
    : undefined
  return (
    <>
      {references.length > 0 && (
        <Animated.View entering={fadeIn} exiting={fadeOut} layout={spring}>
          <ReferencedBy
            onOpen={({ id, kind }) => (kind === 'route' ? to.page(`/routes/${id}`) : to.place(markerKey(kind, id)))}
            references={references}
          />
        </Animated.View>
      )}
      {line && (
        // Another one for another change: it fades over the one before.
        <Animated.View entering={fadeIn} exiting={fadeOut} key={`${line.timestamp} ${line.actor.name}`} layout={spring}>
          <UpdatedLine text={updatedText(line, now)} />
        </Animated.View>
      )}
    </>
  )
}
