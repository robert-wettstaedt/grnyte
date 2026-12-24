import { useEffect, useRef, type ComponentRef } from 'react'
import { ScrollView, Text } from 'react-native'
import { useReducedMotion } from '../../loading/reducedMotion'
import { RowPlaceholders } from '../../loading/row/RowPlaceholders'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { scrollFor } from './scroll'
import { TopoRouteRow } from './TopoRouteRow'
import type { ListedRoute } from './view'

type Props = {
  /** Said in place of the rows of a topo that has no lines. */
  empty: boolean
  grade: (gradeFk: number | undefined) => string
  /** Rows in place of a topo that is still read. */
  loading: boolean
  /** The route whose line is marked. */
  marked: number | undefined
  onPress: (routeId: number) => void
  /** How much of the list lies below the window's edge. */
  padding: number
  routes: ListedRoute[]
}

type Row = { height: number; y: number }

/** The routes drawn on a topo. A marked one that is out of view is scrolled into it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rule is view.test.ts, drawn by its stories
export function TopoRoutes({ empty, grade, loading, marked, onPress, padding, routes }: Props) {
  const { muted } = useTheme()
  const still = useReducedMotion()
  const list = useRef<ComponentRef<typeof ScrollView>>(null)
  const rows = useRef(new Map<number, Row>())
  const offset = useRef(0)
  const viewport = useRef(0)
  const show = (row: Row | undefined) => reveal(list.current, row, offset.current, viewport.current - padding, !still)
  const last = useRef({ marked, padding })
  // Also when the sheet takes room away, which can cover the marked row. One that gives room covers nothing.
  useEffect(() => {
    const before = last.current
    last.current = { marked, padding }
    if (marked === before.marked && padding <= before.padding) return
    reveal(list.current, rows.current.get(marked ?? NaN), offset.current, viewport.current - padding, !still)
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
          grade={grade(route.gradeFk)}
          gradeFk={route.gradeFk}
          key={route.id}
          marked={route.id === marked}
          name={route.name === '' ? m.common_unnamed() : route.name}
          number={route.number}
          onLayout={(row) => {
            rows.current.set(route.id, row)
            // Marked on arrival, before it had a place.
            if (route.id === marked) show(row)
          }}
          onPress={() => onPress(route.id)}
          separated={index > 0}
        />
      ))}
    </ScrollView>
  )
}

function reveal(
  list: ComponentRef<typeof ScrollView> | null,
  row: Row | undefined,
  offset: number,
  viewport: number,
  animated: boolean,
) {
  const y = row && scrollFor(row, offset, viewport)
  if (y != null) list?.scrollTo({ animated, y })
}
