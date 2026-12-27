import { canEditTopo } from '@grnyte/shared/entities/guidebook/topo/permissions'
import { useIsFocused, useLocalSearchParams, useRouter, type Href } from 'expo-router'
import { useLayoutEffect, useRef } from 'react'
import { Platform, ScrollView, View, type ScrollViewInstance } from 'react-native'
import { SafeAreaProvider, SafeAreaView, type Edge } from 'react-native-safe-area-context'
import { useReader } from '../../account/useReader'
import { routeMenu } from '../../actions/rules/entries'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { PlaceDistance } from '../../map/place/body/PlaceDistance'
import { useShowOnMap } from '../../map/place/places'
import { Markdown } from '../../markdown/Markdown'
import { missingNotice } from '../../pages/missingNotice'
import { m } from '../../paraglide/messages'
import { useGradeOf } from '../../settings/useGradeOf'
import { useBarInset } from '../../shell/barInset'
import { TopoPicture } from '../../topo/picture/TopoPicture'
import { COLUMN } from '../../ui/column'
import { useGroupColors } from '../../ui/group'
import { ContentNotice } from '../../ui/notice/ContentNotice'
import { useRoutePage } from '../data/useRoutePage'
import { DrawRow } from './DrawRow'
import { RouteHeader } from './header/RouteHeader'
import { RouteActions } from './RouteActions'
import { RouteBar } from './RouteBar'
import { RouteBody } from './RouteBody'

/** The sibling bar with the room around it. */
const BAR = 88
/** The notice stands in the middle between the bars, which on iOS lie over the page. */
const NOTICE_EDGES: Edge[] = Platform.OS === 'ios' ? ['bottom', 'left', 'right', 'top'] : ['left', 'right']

/** A route's page, on the tab it was opened from. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function RouteScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const showOnMap = useShowOnMap()
  const focused = useIsFocused()
  const { access, id: userId, ready: known } = useReader()
  const gradeOf = useGradeOf()
  const inset = useBarInset()
  const { page } = useGroupColors()
  const list = useRef<ScrollViewInstance>(null)
  const step = useRef<{ id: string; top: number }>(undefined)
  const { best, nav, retry, route, state } = useRoutePage(Number(id))
  // To the top together with the new content: at the tap, the old route would jump there first.
  useLayoutEffect(() => {
    if (route == null || step.current?.id !== String(route.id)) return
    list.current?.scrollTo({ animated: false, y: step.current.top })
    step.current = undefined
  }, [route])
  const notice = state === 'ready' ? undefined : missingNotice({ onRetry: retry, state, what: 'route' })
  // With what the reader may do, not before it: else a row would come late and push the rest down.
  const ready = state === 'ready' && known ? route : undefined
  const showBlock = () => route && showOnMap(`block-${route.block.id}`)
  const row = { createdBy: route?.createdBy ?? null, regionFk: route?.regionFk ?? -1 }
  const draws = ready != null && best === null && canEditTopo(access, row)
  return (
    <>
      <RouteHeader
        facts={route && { grade: gradeOf(route.gradeFk), gradeFk: route.gradeFk, rating: route.rating }}
        name={route == null ? '' : route.name || m.common_unnamed()}
      />
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        <LoadingScreen>
          {notice ? (
            <SafeAreaView edges={NOTICE_EDGES} style={{ backgroundColor: page, flex: 1 }}>
              <ScrollView contentContainerStyle={{ flexGrow: 1, paddingBottom: inset }}>
                <ContentNotice {...notice} announce={focused} />
              </ScrollView>
            </SafeAreaView>
          ) : (
            <ScrollView
              contentContainerStyle={{ paddingBottom: inset + BAR, paddingTop: 12 }}
              contentInsetAdjustmentBehavior="automatic"
              ref={list}
              // iOS scrolls below zero, to under the header, only with this.
              scrollToOverflowEnabled
              style={{ backgroundColor: page }}
            >
              {/* Inside: around it, the header's blur would end at these edges too. */}
              <SafeAreaView edges={['left', 'right']}>
                <View style={COLUMN}>
                  <RouteBody
                    actions={
                      ready && (
                        <RouteActions entries={routeMenu(access, userId, row)} onShowOnMap={showBlock} route={ready} />
                      )
                    }
                    description={ready?.description ? <Markdown markdown={ready.description} /> : undefined}
                    distance={ready?.spot && <PlaceDistance front={focused} spot={ready.spot} />}
                    onBlock={showBlock}
                    route={ready}
                    topo={
                      best && ready ? (
                        <TopoPicture
                          lines={best.view.lines}
                          marked={best.line.id}
                          onOpen={() =>
                            router.push(`/blocks/${ready.block.id}/topos/${best.view.id}?route=${ready.id}` as Href)
                          }
                          topo={best.view}
                        />
                      ) : draws ? (
                        <DrawRow />
                      ) : undefined
                    }
                  />
                </View>
              </SafeAreaView>
            </ScrollView>
          )}
          {route != null && (
            <RouteBar
              action={{ label: m.routes_log(), onPress: () => router.push(`/routes/${route.id}/ascents/add` as Href) }}
              nav={nav}
              // The same page: back leads to where the reader came from, and only what differs changes.
              onStep={(sibling, top) => {
                step.current = { id: sibling, top }
                router.setParams({ id: sibling })
              }}
            />
          )}
        </LoadingScreen>
      </SafeAreaProvider>
    </>
  )
}
