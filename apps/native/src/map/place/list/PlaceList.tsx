import { FlashList, type FlashListProps } from '@shopify/flash-list'
import { useImperativeHandle, useInsertionEffect, useState, type ReactNode, type Ref, type RefObject } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { SectionCount } from '../../../route/section/SectionCount'
import { SectionHeading } from '../../../route/section/SectionHeading'
import { groupRow, SEPARATOR } from '../../../ui/group'
import { CardRow } from '../../../ui/kind/CardRow'
import { useRowGround } from '../../../ui/kind/rowGround'
import { SWAP } from '../../../ui/motion/useLayoutMotion'
import { cellsOf, type Cell } from './cells'
import type { Inside } from './inside'
import { useArrivals } from './motion/useArrivals'
import { useSlide } from './motion/useSlide'
import { CellsContext, PlaceCell } from './PlaceCell'
import { indexOf, type Kept } from './scroll/kept'
import { useKeptScroll } from './scroll/useKeptScroll'
import { useBuildUp } from './useBuildUp'

interface Props extends Pick<FlashListProps<Cell>, 'onLayout' | 'style'> {
  /** At the end of the rows' heading, after the count. */
  action?: ReactNode
  /** What stands above the rows, or alone. */
  children: ReactNode
  /** The room below the last row. */
  end: number
  /** What stands below the rows. */
  foot?: ReactNode
  /** The visit's: another one starts anew. */
  id: number
  inside?: Inside
  /** Where each visit's list was left. */
  scrolls: RefObject<Map<number, Kept>>
  /** Called before what stands above the rows grows by so much (less than 0: shrinks). What was pressed stays where it
   *  is: the list does not follow its rows, and scrolls back by what goes away. */
  still?: Ref<(by: number) => void>
  /** The height of the list's own view. */
  viewport: number
}

/** The one list of a place's sheet, which draws only the rows in reach. It is there without rows too: Android's sheet
 *  drags with the first list it finds. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function PlaceList({
  action,
  children,
  end,
  foot,
  id,
  inside,
  onLayout,
  scrolls,
  still,
  style,
  viewport,
}: Props) {
  const links = inside?.links ?? []
  const cells = cellsOf(links)
  const keys = links.map(({ key }) => key)
  const { free, kept, letGo, ref, restore, room, ...scroll } = useKeptScroll(id, scrolls)
  const start = kept?.row
  useImperativeHandle(still, () => (by: number) => {
    const list = ref.current
    list?.prepareForLayoutAnimationRender()
    if (list && by < 0)
      list.scrollToOffset({ animated: false, offset: Math.max(0, list.getAbsoluteLastScrollOffset() + by) })
  })
  // FlashList holds the rows in view while those above turn out higher than guessed. Not when the rows change: a new
  // first one would scroll the head away.
  const arrived = useArrivals(id, keys, (moves) => {
    ref.current?.prepareForLayoutAnimationRender()
    // The rows slide then. Following the kept one as well would move them twice.
    if (moves) letGo()
  })
  // The marks can wrap a name, and the rows then keep their place as with any other change.
  const marked = links[0]?.selected != null
  useInsertionEffect(() => ref.current?.prepareForLayoutAnimationRender(), [marked, ref])
  // The list's own height is only known once it shows, and with 0 it would stop a screen too early.
  const { height: screen } = useWindowDimensions()
  const [height, setHeight] = useState(0)
  // Android shows the first rows at guessed places, far apart, before they have their heights.
  const hidden = inside != null && height === 0
  const { drawDistance, rows } = useBuildUp(id, inside != null, { back: kept != null, free })
  const ground = useRowGround()
  const slide = useSlide('height', arrived != null)
  const alike = inside?.alike
  return (
    // The rows of a page that goes go with it at once.
    <LayoutAnimationConfig skipExiting>
      <View style={{ flex: 1 }}>
        <CellsContext value={{ arrived, cells }}>
          <FlashList
            {...scroll}
            CellRendererComponent={PlaceCell}
            // Android passes a drag between the list and the sheet only while the list can scroll at all.
            contentContainerStyle={{
              minHeight: room ? (viewport || screen) + room.y + 1 : viewport + 1,
              paddingBottom: end,
            }}
            data={cells.slice(0, rows)}
            drawDistance={drawDistance}
            // FlashList sends the list there for 0.1 s after the rows show, also under a finger that already moves it.
            initialScrollIndex={start && !(free && height > 0) ? indexOf(keys, start) : undefined}
            initialScrollIndexParams={{ viewOffset: start?.within }}
            keyExtractor={({ link }) => link.key}
            // Not before every row is built: it would stand under the first few.
            ListFooterComponent={rows == null || rows >= cells.length ? <>{foot}</> : null}
            ListHeaderComponent={
              // Not a least height: Android's tiles measure too high at first, and the list would go too far down.
              <View style={{ height: room?.row?.head }}>
                {children}
                {inside && (
                  <SectionHeading title={inside.title}>
                    {(inside.count != null || action != null) && (
                      // One child: the heading spreads its children apart.
                      <View style={styles.end}>
                        {inside.count != null && (
                          // It makes room for "Select all", and fades as those words do.
                          <Animated.View {...SWAP}>
                            <SectionCount>{inside.count}</SectionCount>
                          </Animated.View>
                        )}
                        {action}
                      </View>
                    )}
                  </SectionHeading>
                )}
                {/* On iOS one card behind the rows, or the page shows between two of them while they close up. */}
                {inside && SEPARATOR && (
                  <Animated.View style={[styles.card, groupRow(true, true), ground, { height }, slide]} />
                )}
              </View>
            }
            // Until then the list goes back to its place itself. FlashList correcting it too would move the rows twice.
            maintainVisibleContentPosition={{ disabled: kept != null && !free }}
            nestedScrollEnabled
            onCommitLayoutEffect={() => {
              setHeight(ref.current?.getChildContainerDimensions().height ?? 0)
              restore()
            }}
            onLayout={onLayout}
            ref={ref}
            renderItem={({ item: { first, last, link } }) => (
              <CardRow alike={alike} first={first} last={last} link={link} />
            )}
            style={[style, hidden && { opacity: 0 }]}
          />
        </CellsContext>
      </View>
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  card: { left: 0, position: 'absolute', right: 0, top: '100%' },
  end: { alignItems: 'center', flexDirection: 'row', gap: 12 },
})
