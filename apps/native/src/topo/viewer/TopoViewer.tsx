import { toSheetNav } from '@grnyte/shared/navigation/siblings'
import { useState, type ReactNode } from 'react'
import { StatusBar } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import type { AscentType } from '../../ascents/types'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { m } from '../../paraglide/messages'
import type { GradeOf } from '../../settings/useGradeOf'
import { SiblingPill } from '../../siblings/SiblingPill'
import { Stepped } from '../../ui/motion/step/Stepped'
import { useStep } from '../../ui/motion/step/useStep'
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
  gradeOf: GradeOf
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
  /** How the reader did on each route, by its id. */
  types: ReadonlyMap<number, AscentType>
}

/** A topo: its photo with the route lines, and the routes in a sheet that makes room for it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are view.test.ts, drawn by its stories
export function TopoViewer({ bar, found, gradeOf, onDetails, onMap, onTopo, route, top, topoId, types }: Props) {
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
  const { motion, take } = useStep()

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
                <Stepped id={topo.id} motion={motion}>
                  <TopoStage
                    box={box}
                    lines={lines}
                    loaded={loaded}
                    marked={marked}
                    onLoaded={(told) => setTold({ aspect: told, topo: topoId })}
                    onMark={setMarked}
                    seen={seen}
                    topo={topo}
                  />
                </Stepped>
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
                      onStep={(id, direction) => {
                        take(direction)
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
              <Stepped id={topoId} motion={motion} style={{ flex: 1 }}>
                <TopoRoutes
                  empty={empty}
                  gradeOf={gradeOf}
                  loading={found === undefined}
                  marked={routeOf(lines, marked)}
                  onDetails={onDetails}
                  onMap={onMap}
                  onPress={(routeId) => setMarked(pressed(lines, routeId, marked))}
                  padding={padding}
                  routes={routes}
                  types={types}
                />
              </Stepped>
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
