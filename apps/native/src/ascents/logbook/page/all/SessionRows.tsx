import { FlashList, type FlashListRef } from '@shopify/flash-list'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { LayoutAnimationConfig } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useArrivals } from '../../../../map/place/list/motion/useArrivals'
import { SLIDE } from '../../../../map/place/list/motion/useSlide'
import { CellsContext, PlaceCell } from '../../../../map/place/list/PlaceCell'
import { CountLine } from '../../../../profile/routes/list/CountLine'
import { COLUMN } from '../../../../ui/column'
import { GROUP, GROUP_HEADING, useGroupColors } from '../../../../ui/group'
import type { AscentItem } from '../../../list/items'
import type { LogbookAscent } from '../../ascent'
import { LogbookRow, type RowContent } from '../../LogbookRow'
import type { countOf } from './count'

export interface RowsProps {
  /** The room below the last row, for the bar. */
  bottom: number
  /** The line above the days, see `countOf`. */
  count: ReturnType<typeof countOf>
  /** Each day's heading, then its ascents. */
  items: readonly Item[]
  rowOf: (ascent: LogbookAscent) => RowContent
}

type Item = AscentItem<LogbookAscent>

/** All days of one climber's logbook. It draws only the rows in reach. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function SessionRows({ bottom, count, items, rowOf }: RowsProps) {
  const { heading, page } = useGroupColors()
  const bars = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const ref = useRef<FlashListRef<Item>>(null)
  const keys = items.map(({ key }) => key)
  // Or FlashList scrolls to keep the visible rows where they were.
  const still = () => ref.current?.prepareForLayoutAnimationRender()
  const arrived = useArrivals(1, keys, still)
  const [open, setOpen] = useState<readonly string[]>([])
  // Counts the toggles: each one starts the time of the slide anew.
  const [toggles, setToggles] = useState(0)
  useEffect(() => {
    if (toggles === 0) return
    const wait = setTimeout(() => setToggles(0), SLIDE + 100)
    return () => clearTimeout(wait)
  }, [toggles])
  const toggle = (uuid: string) => {
    still()
    // From the latest state: a second quick tap comes before the first one is drawn.
    setOpen((last) => (last.includes(uuid) ? last.filter((other) => other !== uuid) : [...last, uuid]))
    setToggles((last) => last + 1)
  }
  const [measured, setMeasured] = useState(false)
  return (
    // The rows of a page that goes go with it at once.
    <LayoutAnimationConfig skipExiting>
      <View style={[styles.page, { backgroundColor: page }]}>
        <CellsContext value={{ arrived, keys, slides: toggles > 0 }}>
          <FlashList
            CellRendererComponent={PlaceCell}
            contentContainerStyle={{
              ...COLUMN,
              maxWidth: COLUMN.maxWidth + bars.left + bars.right,
              paddingBottom: bottom,
              paddingLeft: bars.left,
              paddingRight: bars.right,
            }}
            contentInsetAdjustmentBehavior="automatic"
            data={items}
            // Rows that come into reach while one closes are there already, or they would not slide.
            // shortcut: covers a row about half a screen high, draw further if notes get longer
            drawDistance={height}
            // A row is drawn again when it opens or closes.
            extraData={open}
            getItemType={(item) => ('heading' in item ? 'heading' : 'row')}
            keyExtractor={({ key }) => key}
            ListHeaderComponent={count && <CountLine {...count} />}
            onCommitLayoutEffect={() => setMeasured(true)}
            ref={ref}
            renderItem={({ item }) =>
              'heading' in item ? (
                <View style={styles.heading}>
                  <Text accessibilityRole="header" style={[GROUP_HEADING, { color: heading }]}>
                    {item.heading}
                  </Text>
                </View>
              ) : (
                <LogbookRow
                  {...rowOf(item.ascent)}
                  expanded={open.includes(item.key)}
                  first={item.first}
                  last={item.last}
                  onToggle={() => toggle(item.key)}
                />
              )
            }
            // Android shows the first rows at guessed places, far apart, before they have their heights.
            style={!measured && styles.hidden}
            testID="sessionList"
          />
        </CellsContext>
      </View>
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  heading: { paddingBottom: 8, paddingHorizontal: GROUP.margin + GROUP.padding, paddingTop: 24 },
  hidden: { opacity: 0 },
  page: { flex: 1 },
})
