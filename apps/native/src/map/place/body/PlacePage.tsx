import { useIsFocused } from 'expo-router'
import { use, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Platform, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReader } from '../../../account/useReader'
import { RouteGrades } from '../../../areas/grades/RouteGrades'
import { useOwnTypes } from '../../../ascents/own/useOwnTypes'
import { CollapsibleMarkdown } from '../../../markdown/CollapsibleMarkdown'
import { LinkOpeners } from '../../../markdown/LinkOpeners'
import { m } from '../../../paraglide/messages'
import { PageFoot } from '../../../route/page/foot/PageFoot'
import { useGradeOf } from '../../../settings/useGradeOf'
import { useGradeScale } from '../../../settings/useGradeScale'
import { useGrading } from '../../../settings/useGrading'
import { useGroupColors } from '../../../ui/group'
import { kindOf } from '../../../ui/kind/kind'
import { OnGlass } from '../../../ui/kind/rowGround'
import { ContentNotice } from '../../../ui/notice/ContentNotice'
import { SearchList } from '../../explore/results/SearchList'
import { useExplore } from '../../explore/state'
import { idOf } from '../../markers/places/places'
import { SheetHeader } from '../../sheet/SheetHeader'
import { RESULTS, type Visit } from '../history/history'
import { insideOf } from '../list/inside'
import { PlaceList } from '../list/PlaceList'
import { usePlacesOpen } from '../places'
import { floats } from '../surface'
import { PlaceCoordinates } from './coordinates/PlaceCoordinates'
import type { PlaceLink, RouteLink } from './data/details'
import { facts } from './data/facts'
import { useDetails } from './data/useDetails'
import { PlaceActions } from './PlaceActions'
import { PlaceBody } from './PlaceBody'
import { PlaceDistance } from './PlaceDistance'

interface Props {
  /** The one in front. */
  current: boolean
  visit: Pick<Visit, 'gone' | 'id' | 'key' | 'uuid'>
}

/** One place of the sheet or the panel. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its data is details.test.ts; checked on devices
export function PlacePage({ current, visit }: Props) {
  const { id, key: place } = visit
  const { back, close, goTo, history, lowered, open, opened, scrolls, setHeader, showAgain, surface, typing } =
    usePlacesOpen()
  const details = useDetails(place, visit)
  const results = place === RESULTS
  // A closed panel keeps its last places, and the search covers an open one.
  const front = current && !typing && history.visits.length > 0
  // The panel stays beside the tabs: another one may be in front.
  const heard = useIsFocused() && front
  const { found } = useExplore()
  const gradeOf = useGradeOf()
  const types = useOwnTypes()
  const { imperial, ready } = useReader()
  const insets = useSafeAreaInsets()
  const { grades } = useGrading()
  const scale = useGradeScale()
  const { page } = useGroupColors()
  const onGlass = use(OnGlass)
  const [viewport, setViewport] = useState(0)
  const still = useRef<(by: number) => void>(null)
  const [height, setHeight] = useState<number>()
  const tell = useEffectEvent(setHeader)
  // Also once it is in front again: its header does not change then.
  useEffect(() => {
    if (current && height != null) tell(height)
  }, [current, height])
  const onOpen = (link: PlaceLink | RouteLink) =>
    link.kind === 'route' ? goTo(`/explore/routes/${link.id}`) : open(link.key)
  // iOS lets a low sheet with a tall header reach into the bottom safe area, where the list's first row would show cut.
  const covered = lowered || viewport <= insets.bottom
  const area = details != null && (details.kind === 'area' || details.kind === 'sector') ? details : undefined
  return (
    // A view of its own: the sheet on iOS stretches a list it finds straight inside itself over the header.
    <View collapsable={false} onAccessibilityEscape={() => back()} style={{ flex: 1 }}>
      <SheetHeader
        facts={results ? '' : facts(place, details)}
        // Parking says what it is by its name.
        kind={details == null || details.kind === 'parking' ? undefined : kindOf(details.kind)}
        onClose={close}
        onHeight={setHeight}
        title={results ? counted(found) : details === null ? gone(place) : details?.name}
        // Below its own handle, not the system's grabber.
        top={surface === 'sheet' ? undefined : surface === 'card' ? 4 : 16}
      />
      {/* Around the list, for the slide over the grades. */}
      <GestureHandlerRootView style={{ flex: 1 }}>
        <LinkOpeners
          value={{
            page: (path) => {
              if (path.startsWith('/routes/')) goTo(`/explore/${path.slice(1)}`)
            },
            place: open,
          }}
        >
          <PlaceList
            end={16 + (floats(surface, Platform.OS) ? 0 : insets.bottom)}
            foot={
              area && (
                <PageFoot
                  // Android shows every place in one page.
                  key={place}
                  subject={{ id: idOf(place), type: 'areas' }}
                />
              )
            }
            id={id}
            inside={details ? insideOf(details, { gradeOf, onOpen, types }) : undefined}
            onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.height)}
            scrolls={scrolls}
            still={still}
            // Or its first row would show below the header, in the space of the system's own bar. And Android's one list would
            // show the last place's rows as they fade. Not before the reader's units are known: they would change in view.
            style={{ opacity: covered || (!results && (details === undefined || !ready)) ? 0 : 1 }}
            viewport={viewport}
          >
            {results && <SearchList announce={heard} heading={false} scrolled={() => scrolls.current.has(id)} />}
            {/* The page of the results has no details either. The view keeps the notice at the top: see `SearchNotice`. */}
            {!results && details === null && (
              <View>
                <ContentNotice
                  announce={heard && `${gone(place)}. ${m.error_gone_body()}`}
                  description={m.error_gone_body()}
                  icon="map-pin-x"
                />
              </View>
            )}
            {details != null && (
              <PlaceBody
                actions={
                  <PlaceActions details={details} onShowOnMap={details.located ? showAgain : undefined} place={place} />
                }
                coordinates={details.kind === 'parking' && details.spot && <PlaceCoordinates spot={details.spot} />}
                description={
                  area && area.description.trim() !== '' ? (
                    <CollapsibleMarkdown
                      before={(by) => still.current?.(by)}
                      ground={onGlass ? null : page}
                      // The sheet leaves for a route's page and comes back to where it was scrolled.
                      kept={{
                        read: () => opened.current.has(id),
                        write: (open) => (open ? opened.current.add(id) : opened.current.delete(id)),
                      }}
                      markdown={area.description}
                    />
                  ) : undefined
                }
                details={details}
                distance={details.spot && <PlaceDistance front={front} imperial={imperial} spot={details.spot} />}
                grades={
                  area?.typed && (
                    <RouteGrades
                      countByGrade={area.grades}
                      grades={grades}
                      loading={scale === undefined || grades.length === 0}
                      routeCount={area.routeCount}
                      scale={scale ?? 'FB'}
                    />
                  )
                }
                key={id}
                onOpen={onOpen}
              />
            )}
          </PlaceList>
        </LinkOpeners>
      </GestureHandlerRootView>
    </View>
  )
}

/** The count, once it is known: not while the answer or the first sync is awaited. */
const counted = ({ results, state }: ReturnType<typeof useExplore>['found']) =>
  state === 'results' || state === 'none' ? m.search_resultCount({ count: results.length }) : undefined

const gone = (place: string) =>
  place.startsWith('block')
    ? m.blocks_notFound()
    : place.startsWith('parking')
      ? m.parking_notFound()
      : m.areas_notFound()
