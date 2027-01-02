import { FlashList, type FlashListRef } from '@shopify/flash-list'
import { useRef, useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { UNSPOKEN } from '../../../ascents/row/opening/ToggleRow'
import { LoadingText } from '../../../loading/LoadingText'
import { cellsOf, type Cell } from '../../../map/place/list/cells'
import { useArrivals } from '../../../map/place/list/motion/useArrivals'
import { useSlide } from '../../../map/place/list/motion/useSlide'
import { CellsContext, PlaceCell } from '../../../map/place/list/PlaceCell'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../../ui/a11y/textScale'
import { COLUMN } from '../../../ui/column'
import { GROUP, groupRow, SEPARATOR, useGroupColors } from '../../../ui/group'
import { CardRow, type CardLink } from '../../../ui/kind/CardRow'
import { useRowGround } from '../../../ui/kind/rowGround'

interface Props {
  /** The room below the last row, for the bar. */
  bottom: number
  /** At the end of the count's line: what the list has in its title on the profile. */
  control?: ReactNode
  /** One per route, which the line above them counts. One without a name stands for a route that is not read yet. */
  links: readonly CardLink[]
  /** The list itself is on its way: the links are placeholders, and so is their count. */
  loading?: boolean
}

const SPOKEN = { accessibilityElementsHidden: false, importantForAccessibility: 'auto' } as const

/** All routes of a list as the rows of one card, below how many there are. It draws only the rows in reach. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function RouteList({ bottom, control, links, loading = false }: Props) {
  const { muted } = useTheme()
  const { page } = useGroupColors()
  const bars = useSafeAreaInsets()
  const ground = useRowGround()
  const ref = useRef<FlashListRef<Cell>>(null)
  const cells = cellsOf(links)
  // Another list while it loads: the rows that take the placeholders' place did not arrive among others.
  const arrived = useArrivals(
    loading ? 0 : 1,
    links.map(({ key }) => key),
    // Or FlashList scrolls to keep the visible rows where they were.
    () => ref.current?.prepareForLayoutAnimationRender(),
  )
  const [height, setHeight] = useState(0)
  const slide = useSlide('height', arrived != null)
  return (
    // The rows of a page that goes go with it at once.
    <LayoutAnimationConfig skipExiting>
      {/* Not collapsed: iOS finds the list for its bars only down the first child of each view. */}
      <View collapsable={false} style={[styles.page, { backgroundColor: page }]}>
        <CellsContext value={{ arrived, cells }}>
          <FlashList
            CellRendererComponent={PlaceCell}
            contentContainerStyle={{
              ...COLUMN,
              maxWidth: COLUMN.maxWidth + bars.left + bars.right,
              paddingBottom: bottom + GROUP.margin,
              paddingLeft: bars.left,
              paddingRight: bars.right,
            }}
            contentInsetAdjustmentBehavior="automatic"
            data={cells}
            keyExtractor={({ link }) => link.key}
            ListHeaderComponent={
              <View>
                <View style={styles.head}>
                  {/* The bar takes no room by itself: in large text the control would stand on it. */}
                  <View style={[styles.count, loading && styles.waiting]}>
                    <LoadingText
                      maxFontSizeMultiplier={MAX_TEXT_SCALE}
                      style={[styles.countText, { color: muted }]}
                      value={loading ? undefined : m.routes_routesCount({ count: links.length })}
                      width="100%"
                    />
                  </View>
                  {control}
                </View>
                {/* On iOS one card behind the rows, or the page shows between two of them while they close up. */}
                {SEPARATOR && <Animated.View style={[styles.card, groupRow(true, true), ground, { height }, slide]} />}
              </View>
            }
            onCommitLayoutEffect={() => setHeight(ref.current?.getChildContainerDimensions().height ?? 0)}
            ref={ref}
            renderItem={({ item: { first, last, link } }) => (
              // A row without a name is still a button to a screen reader.
              <View {...(link.name == null ? UNSPOKEN : SPOKEN)}>
                <CardRow alike first={first} last={last} link={link} />
              </View>
            )}
            // Android shows the first rows at guessed places, far apart, before they have their heights.
            style={links.length > 0 && height === 0 && styles.hidden}
            testID="routeList"
          />
        </CellsContext>
      </View>
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  card: { left: 0, position: 'absolute', right: 0, top: '100%' },
  count: { flexShrink: 1 },
  countText: { fontSize: 13, lineHeight: 18 },
  head: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
    minHeight: 18,
    paddingBottom: 8,
    paddingHorizontal: GROUP.margin + GROUP.padding,
    paddingTop: 12,
  },
  hidden: { opacity: 0 },
  page: { flex: 1 },
  waiting: { width: 80 },
})
