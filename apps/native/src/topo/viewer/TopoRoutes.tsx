import { useEffect, useRef, type ComponentRef, type RefObject } from 'react'
import { ScrollView, Text } from 'react-native'
import type { AscentType } from '../../ascents/types'
import { useReducedMotion } from '../../loading/reducedMotion'
import { RowPlaceholders } from '../../loading/row/RowPlaceholders'
import { m } from '../../paraglide/messages'
import type { GradeOf } from '../../settings/useGradeOf'
import { useTheme } from '../../theme/useTheme'
import { scrollFor } from './scroll'
import { TopoRouteRow } from './TopoRouteRow'
import type { ListedRoute } from './view'

type Props = {
  /** Said in place of the rows of a topo that has no lines. */
  empty: boolean
  gradeOf: GradeOf
  /** Rows in place of a topo that is still read. */
  loading: boolean
  /** The route whose line is marked. */
  marked: number | undefined
  /** Opens a route's page. */
  onDetails: (routeId: number) => void
  /** Shows the block on the map. */
  onMap: () => void
  onPress: (routeId: number) => void
  /** How much of the list lies below the window's edge. */
  padding: number
  routes: ListedRoute[]
  /** How the reader did on each route, by its id. */
  types: ReadonlyMap<number, AscentType>
}

type Row = { height: number; y: number }

/** The routes drawn on a topo. A marked one that is out of view is scrolled into it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rule is view.test.ts, drawn by its stories
export function TopoRoutes({
  empty,
  gradeOf,
  loading,
  marked,
  onDetails,
  onMap,
  onPress,
  padding,
  routes,
  types,
}: Props) {
  const { muted } = useTheme()
  const still = useReducedMotion()
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  const rows = useRef(new Map<number, Row>())
  const offset = useRef(0)
  const viewport = useRef(0)
  const show = (row: Row | undefined) => reveal(list, row, offset.current, viewport.current - padding, !still)
  const last = useRef(padding)
  // The sheet takes room away, which can cover the marked row. One that gives room covers nothing.
  useEffect(() => {
    const before = last.current
    last.current = padding
    if (padding <= before) return
    reveal(list, rows.current.get(marked ?? NaN), offset.current, viewport.current - padding, !still)
  }, [marked, padding, still])

  return (
    <ScrollView
      contentContainerStyle={{ paddingBottom: padding }}
      onLayout={({ nativeEvent }) => (viewport.current = nativeEvent.layout.height)}
      onScroll={({ nativeEvent }) => (offset.current = nativeEvent.contentOffset.y)}
      ref={list}
      scrollEventThrottle={16}
    >
      {loading && <RowPlaceholders count={3} lines={1} />}
      {empty && <Text style={{ color: muted, fontSize: 15, padding: 16 }}>{m.topos_noRoutesDrawn()}</Text>}
      {routes.map((route, index) => (
        <TopoRouteRow
          grade={gradeOf(route.gradeFk)}
          gradeFk={route.gradeFk}
          key={route.id}
          marked={route.id === marked}
          name={route.name === '' ? m.common_unnamed() : route.name}
          number={route.number}
          onDetails={() => onDetails(route.id)}
          onLayout={(row) => {
            rows.current.set(route.id, row)
            // A mark opens the row, so its layout always follows: only then its whole height is known.
            if (route.id === marked) show(row)
          }}
          onMap={onMap}
          onPress={() => onPress(route.id)}
          separated={index > 0}
          type={types.get(route.id)}
        />
      ))}
    </ScrollView>
  )
}

function reveal(
  list: RefObject<ComponentRef<typeof ScrollView> | null>,
  row: Row | undefined,
  offset: number,
  viewport: number,
  animated: boolean,
) {
  const y = row && scrollFor(row, offset, viewport)
  // A frame later: at once and unanimated, Android stops at the end the list had before the row opened.
  if (y != null) requestAnimationFrame(() => list.current?.scrollTo({ animated, y }))
}
