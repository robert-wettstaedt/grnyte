import { useState, type ReactElement, type ReactNode } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { LoadingText } from '../../loading/LoadingText'
import type { RowLead } from '../../loading/row/Row'
import { RowPlaceholders } from '../../loading/row/RowPlaceholders'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { COLUMN } from '../../ui/column'
import { GROUP, GROUP_HEADING, groupRow, useGroupColors } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { ContentNotice } from '../../ui/notice/ContentNotice'
import type { ContentNoticeProps } from '../../ui/notice/props'
import { useNoticeRoom } from '../../ui/notice/useNoticeRoom'
import type { Ascent } from '../ascent'
import type { AscentItem } from './items'
import { useBringIntoView } from './useBringIntoView'

export interface FooterPart {
  element: ReactElement
  key: string
  /** It fades out when it goes. Not what another one replaces at a new place: the two would show at once. */
  leaves?: boolean
}

interface Props<A extends Ascent> {
  /** The room the content leaves free at its end, for the bar. */
  bottom?: number
  /** Below the rows or what stands in for them, each moving with them by itself. Another `key` is another part, which fades in at its place. */
  footer?: readonly FooterPart[]
  /** Above the rows and scrolling with them. */
  header?: ReactElement
  /** The headings and rows. */
  items: readonly AscentItem<A>[]
  /** What the placeholders of the rows start with. */
  lead?: RowLead
  loading?: boolean
  /** Why there are no rows, in their place. */
  notice?: ContentNoticeProps
  renderRow: (ascent: A, place: { first: boolean; last: boolean }) => ReactNode
  /** The `uuid` of the row to bring into view once, without motion: the one a link led to. */
  scrollTo?: string
}

/** Android's content starts below its bar, and its end is padded. */
const NO_BARS = { bottom: 0, top: 0 }

/** Ascents under headings, or why there are none. It stands inside a `SafeAreaProvider` of its page. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function AscentList<A extends Ascent>({
  bottom = 0,
  footer,
  header,
  items: lines,
  lead,
  loading = false,
  notice,
  renderRow,
  scrollTo,
}: Props<A>) {
  const { group, heading, page } = useGroupColors()
  const room = useNoticeRoom()
  const [measured, setMeasured] = useState(false)
  // The next notice starts without a height again.
  if (!notice && measured) setMeasured(false)
  // Inside the list: around it, iOS would end the blur of the header at the side edges too.
  const bars = useSafeAreaInsets()
  const { closeUp, fadeIn, fadeOut, spring } = useLayoutMotion()
  const items = loading || notice ? [] : lines
  const bringIntoView = useBringIntoView<AscentItem<A>>(
    scrollTo,
    items.findIndex(({ key }) => key === scrollTo),
    Platform.OS === 'ios' ? bars : NO_BARS,
  )
  return (
    <LoadingScreen>
      <View style={[styles.page, { backgroundColor: page }]}>
        <Animated.FlatList
          contentContainerStyle={[
            COLUMN,
            {
              maxWidth: COLUMN.maxWidth + bars.left + bars.right,
              paddingBottom: bottom,
              paddingLeft: bars.left,
              paddingRight: bars.right,
            },
            // With parts below it, the notice takes only its own room.
            notice && !footer?.length && room,
          ]}
          contentInsetAdjustmentBehavior="automatic"
          data={items}
          itemLayoutAnimation={spring}
          // A list of its own while it loads: the first rows then take the placeholders' place without a fade.
          key={String(loading)}
          keyExtractor={(item) => item.key}
          ListEmptyComponent={
            loading ? (
              <>
                <View style={styles.heading}>
                  <LoadingText style={GROUP_HEADING} value={undefined} width={120} />
                </View>
                <View style={[groupRow(true, true), styles.loading, { backgroundColor: group }]}>
                  <RowPlaceholders lead={lead} />
                </View>
              </>
            ) : (
              notice && (
                // A hosted notice has no height at first: parts below it wait, or they would start on top of it.
                <View onLayout={(event) => setMeasured(event.nativeEvent.layout.height > 0)} style={styles.notice}>
                  <ContentNotice {...notice} />
                </View>
              )
            )
          }
          ListFooterComponent={
            // No cell, so `itemLayoutAnimation` leaves it out: it would jump over the rows that still move.
            footer?.length && !loading && (!notice || measured) ? (
              // No style or name: as a view of its own it would carry its parts along at once, before they slide.
              <View>
                {footer.map(({ element, key, leaves }) => (
                  <Animated.View
                    entering={fadeIn}
                    exiting={leaves ? fadeOut : undefined}
                    key={key}
                    layout={notice ? undefined : spring}
                  >
                    {element}
                  </Animated.View>
                ))}
              </View>
            ) : undefined
          }
          ListHeaderComponent={header}
          // Android would cut off rows below the new, shorter end at once, before they have moved up or faded.
          removeClippedSubviews={false}
          renderItem={({ item }) =>
            'heading' in item ? (
              <Animated.View entering={fadeIn} exiting={fadeOut} style={styles.heading}>
                <Text accessibilityRole="header" style={[GROUP_HEADING, { color: heading }]}>
                  {item.heading}
                </Text>
              </Animated.View>
            ) : (
              // Its height moves with the row inside, or a closing row would be cut off at once.
              <Animated.View
                entering={fadeIn}
                exiting={item.last ? fadeOut : closeUp}
                layout={spring}
                style={styles.row}
              >
                {/* A view of its own: an animated one keeps its first ref when another row is linked. */}
                <View ref={item.key === scrollTo ? bringIntoView.row : undefined}>{renderRow(item.ascent, item)}</View>
              </Animated.View>
            )
          }
          skipEnteringExitingAnimations
          {...bringIntoView.list}
        />
      </View>
    </LoadingScreen>
  )
}

const styles = StyleSheet.create({
  heading: { paddingBottom: 8, paddingHorizontal: GROUP.margin + GROUP.padding, paddingTop: 24 },
  loading: { paddingHorizontal: GROUP.padding, paddingVertical: 4 },
  notice: { flexGrow: 1 },
  page: { flex: 1 },
  row: { overflow: 'hidden' },
})
