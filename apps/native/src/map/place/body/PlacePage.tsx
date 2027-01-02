import { canEditArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import { canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
import { useIsFocused } from 'expo-router'
import { use, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Platform, StyleSheet, useWindowDimensions, View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReader } from '../../../account/useReader'
import { RouteGrades } from '../../../areas/grades/RouteGrades'
import { useOwnTypes } from '../../../ascents/own/useOwnTypes'
import { CollapsibleMarkdown } from '../../../markdown/CollapsibleMarkdown'
import { LinkOpeners } from '../../../markdown/LinkOpeners'
import { Destination } from '../../../move/Destination'
import { m } from '../../../paraglide/messages'
import { PageFoot } from '../../../route/page/foot/PageFoot'
import { SelectToggle } from '../../../select/SelectToggle'
import { useSelection } from '../../../select/useSelection'
import { useGradeOf } from '../../../settings/useGradeOf'
import { useGradeScale } from '../../../settings/useGradeScale'
import { useGrading } from '../../../settings/useGrading'
import { useGroupColors } from '../../../ui/group'
import { kindOf } from '../../../ui/kind/kind'
import { OnGlass } from '../../../ui/kind/rowGround'
import { SWAP } from '../../../ui/motion/useLayoutMotion'
import { ContentNotice } from '../../../ui/notice/ContentNotice'
import { SearchList } from '../../explore/results/SearchList'
import { useExplore } from '../../explore/state'
import { idOf } from '../../markers/places/places'
import { SheetHeader } from '../../sheet/SheetHeader'
import { RESULTS, type Visit } from '../history/history'
import { heldOf, insideOf } from '../list/inside'
import { PlaceList } from '../list/PlaceList'
import { usePlacesOpen } from '../places'
import { floats, HALF, HANDLE } from '../surface'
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
  const {
    aim,
    back,
    close,
    goTo,
    history,
    lowered,
    open,
    opened,
    openForm,
    scrolls,
    setHeader,
    showAgain,
    surface,
    typing,
  } = usePlacesOpen()
  const details = useDetails(place, visit)
  const results = place === RESULTS
  // A closed panel keeps its last places, and the search covers an open one.
  const front = current && !typing && history.visits.length > 0
  // The panel stays beside the tabs: another one may be in front.
  const heard = useIsFocused() && front
  const { found } = useExplore()
  const gradeOf = useGradeOf()
  const types = useOwnTypes()
  const { access, imperial, ready } = useReader()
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
  // Android's page is as high as the full sheet, below its handle: at half height its end is below the screen.
  // By where the sheet is on its way to: the bar then comes up with it.
  const [tall, setTall] = useState(0)
  const half = useWindowDimensions().height / 2
  const below = Platform.OS === 'android' && surface === 'sheet' && aim === HALF ? Math.max(0, tall + HANDLE - half) : 0
  const area = details != null && (details.kind === 'area' || details.kind === 'sector') ? details : undefined
  const held = details ? heldOf(details) : undefined
  const owner = ready ? details?.owner : undefined
  const selection = useSelection(
    id,
    held?.ids,
    owner != null &&
      (area
        ? canEditArea(access, { regionFk: owner.regionFk, type: area.kind === 'sector' ? 'sector' : 'area' })
        : canEditBlock(access, owner)),
  )
  const inside = details ? insideOf(details, { gradeOf, onOpen, selection, types }) : undefined
  const [bar, setBar] = useState(0)
  const selecting = selection?.active === true
  const floating = floats(surface, Platform.OS)
  return (
    // A view of its own: the sheet on iOS stretches a list it finds straight inside itself over the header.
    <View
      collapsable={false}
      onAccessibilityEscape={() => (selecting ? selection.done() : back())}
      onLayout={({ nativeEvent }) => setTall(nativeEvent.layout.height)}
      style={{ flex: 1 }}
    >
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
            action={
              selection &&
              inside &&
              (selecting ? (
                <Animated.View
                  {...SWAP}
                  key="on"
                  style={{
                    alignItems: 'center',
                    flexDirection: 'row',
                    flexShrink: 1,
                    flexWrap: 'wrap',
                    gap: 12,
                    justifyContent: 'flex-end',
                  }}
                >
                  <SelectToggle
                    label={selection.allTicked ? m.moves_selectNone() : m.moves_selectAll()}
                    onPress={selection.all}
                    testID="selectAll"
                  />
                  <SelectToggle label={m.common_done()} onPress={selection.done} testID="selectDone" />
                </Animated.View>
              ) : (
                <Animated.View {...SWAP} key="off">
                  <SelectToggle label={m.moves_select()} onPress={() => selection.start()} testID="select" />
                </Animated.View>
              ))
            }
            // Never less than without it: the list would jump before the button is measured.
            end={Math.max(selecting ? bar : 0, 16 + (floating ? 0 : insets.bottom))}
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
            inside={inside}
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
      {/* Not over the header of a lowered sheet. */}
      {selecting && held && !covered && (
        <Animated.View {...SWAP} pointerEvents="box-none" style={[StyleSheet.absoluteFill, { bottom: below }]}>
          <Destination
            edges={{ bottom: floating ? 0 : insets.bottom, left: 0, right: 0 }}
            glass={onGlass}
            onHeight={setBar}
            onMove={() => openForm(`/${held.folder}/${selection.picked.join(',')}/move`)}
            swap="move"
            target={
              selection.picked.length === 0
                ? { hint: m.moves_selectFirst() }
                : { label: m.moves_moveSelected({ count: selection.picked.length }) }
            }
          />
        </Animated.View>
      )}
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
