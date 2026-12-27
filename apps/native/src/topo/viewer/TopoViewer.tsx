import { toSheetNav } from '@grnyte/shared/navigation/siblings'
import { useState, type ReactNode } from 'react'
import { StatusBar } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import Animated, { FadeIn, LayoutAnimationConfig } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { m } from '../../paraglide/messages'
import { SiblingPill } from '../../siblings/SiblingPill'
import { DetailsSheet } from '../../ui/sheet/DetailsSheet'
import type { BlockTopos } from '../data/topoQuery'
import { TopoRoutes } from './TopoRoutes'
import { TopoStage } from './TopoStage'
import { markedOf, pressed, routeOf, viewOf, type Choice } from './view'

export type BarTitle = { detail?: string; title: string }

type Props = {
  /** Puts the title into the page's bar: the block, and which of its topos this is. Nothing while it is read. */
  bar?: (title: BarTitle | undefined) => ReactNode
  /** `undefined` while it is read, `null` for a block that is not there. */
  found: BlockTopos | null | undefined
  grade: (gradeFk: number | undefined) => string
  /** Opens a route's page. */
  onDetails: (routeId: number) => void
  /** Shows the block on the map. */
  onMap: () => void
  /** Shows another topo of the block. */
  onTopo: (topoId: number) => void
  /** The route whose line is marked on arrival. */
  route?: number
  /** The height of a header that lies over the page. Without one, the top inset. */
  top?: number
  topoId: number
}

/** A topo: its photo with the route lines, and the routes in a sheet that makes room for it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are view.test.ts, drawn by its stories
export function TopoViewer({ bar, found, grade, onDetails, onMap, onTopo, route, top, topoId }: Props) {
  const { aspect, empty, facts, lines, listed, position, routes, topo, topos } = viewOf(found, topoId)
  const nav = toSheetNav(
    topos.map(({ id }) => ({ id, name: '' })),
    topoId,
    String,
  )
  const [choice, setChoice] = useState<Choice>()
  // What the photo told of its shape, for one stored without a size: the sheet fits it by the same.
  const [told, setTold] = useState<{ aspect: number; topo: number }>()
  const loaded = told?.topo === topoId ? told.aspect : undefined
  const marked = markedOf(lines, route, choice)
  const setMarked = (line: number | undefined) => setChoice({ line })
  // Another topo fades in where the last one was, once: a turned window lays out at once. Not with reduced motion.
  const [shown, setShown] = useState(topoId)
  const arriving =
    shown === topoId
      ? undefined
      : FadeIn.duration(200).withCallback(() => {
          'worklet'
          scheduleOnRN(setShown, topoId)
        })

  return (
    <GestureHandlerRootView style={{ backgroundColor: '#000', flex: 1 }}>
      <LoadingScreen>
        {bar?.(titled(facts, position))}
        {/* Android's. iOS takes the style from the stack. */}
        <StatusBar barStyle="light-content" />
        {listed && (
          <DetailsSheet
            above={(box, seen) =>
              topo != null && (
                <TopoStage
                  arriving={arriving}
                  box={box}
                  key={topo.id}
                  lines={lines}
                  loaded={loaded}
                  marked={marked}
                  onLoaded={(told) => setTold({ aspect: told, topo: topoId })}
                  onMark={setMarked}
                  seen={seen}
                  topo={topo}
                />
              )
            }
            aspect={aspect ?? loaded}
            // Only a block with several topos has the bar, and gives up room for it.
            floating={
              nav == null
                ? undefined
                : (gone) => (
                    <SiblingPill
                      dark
                      hidden={gone}
                      nav={nav}
                      onStep={(id) => {
                        // A line marked here is not marked again on the way back.
                        setChoice(undefined)
                        onTopo(Number(id))
                      }}
                    />
                  )
            }
            top={top}
          >
            {(padding) => (
              // The list of the last topo goes at once, an open row included.
              <LayoutAnimationConfig key={topoId} skipExiting>
                <Animated.View entering={arriving} style={{ flex: 1 }}>
                  <TopoRoutes
                    empty={empty}
                    grade={grade}
                    loading={found === undefined}
                    marked={routeOf(lines, marked)}
                    onDetails={onDetails}
                    onMap={onMap}
                    onPress={(routeId) => setMarked(pressed(lines, routeId, marked))}
                    padding={padding}
                    routes={routes}
                  />
                </Animated.View>
              </LayoutAnimationConfig>
            )}
          </DetailsSheet>
        )}
      </LoadingScreen>
    </GestureHandlerRootView>
  )
}

function titled(block: string | undefined, position: ReturnType<typeof viewOf>['position']): BarTitle | undefined {
  if (block == null) return undefined
  if (position == null) return { title: m.topos_notFound() }
  // A block's only topo has no place in a row to tell.
  return { detail: position.total > 1 ? m.topos_position(position) : undefined, title: block }
}
