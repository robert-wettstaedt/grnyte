import type { ReactElement, ReactNode } from 'react'
import { Platform, StyleSheet, Text, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context'
import { LoadingText } from '../../loading/LoadingText'
import { RowPlaceholders } from '../../loading/row/RowPlaceholders'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { COLUMN } from '../../ui/column'
import { GROUP, GROUP_HEADING, groupRow, useGroupColors } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { ContentNotice } from '../../ui/notice/ContentNotice'
import type { ContentNoticeProps } from '../../ui/notice/props'
import { useNoticeRoom } from '../../ui/notice/useNoticeRoom'
import type { Ascent } from '../ascent'
import { listItems, type Item } from './items'
import { useBringIntoView } from './useBringIntoView'

interface Props {
  /** The room the content leaves free at its end, for the bar. */
  bottom?: number
  community: readonly Ascent[]
  /** Above the rows and scrolling with them. */
  header?: ReactElement
  loading?: boolean
  mine: readonly Ascent[]
  /** Why there are no rows, in their place. */
  notice?: ContentNoticeProps
  renderRow: (ascent: Ascent, place: { first: boolean; last: boolean }) => ReactNode
  /** The `uuid` of the row to bring into view once, without motion: the one a link led to. */
  scrollTo?: string
}

/** Android's content starts below its bar, and its end is padded. */
const NO_BARS = { bottom: 0, top: 0 }

/** A route's ascents, the reader's own first under "Your logbook", or why there are none. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function AscentList({
  bottom = 0,
  community,
  header,
  loading = false,
  mine,
  notice,
  renderRow,
  scrollTo,
}: Props) {
  const { group, heading, page } = useGroupColors()
  const room = useNoticeRoom()
  const bars = useSafeAreaInsets()
  const { closeUp, fadeIn, fadeOut, spring } = useLayoutMotion()
  const items = loading || notice ? [] : listItems(mine, community)
  const bringIntoView = useBringIntoView<Item>(
    scrollTo,
    items.findIndex(({ key }) => key === scrollTo),
    Platform.OS === 'ios' ? bars : NO_BARS,
  )
  return (
    <LoadingScreen>
      {/* Measures itself: beside Android's rail nothing is left to keep clear of. */}
      <SafeAreaView edges={['left', 'right']} style={[styles.page, { backgroundColor: page }]}>
        <Animated.FlatList
          contentContainerStyle={[COLUMN, { paddingBottom: bottom }, notice && room]}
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
                  <RowPlaceholders lead="avatar" />
                </View>
              </>
            ) : (
              notice && <ContentNotice {...notice} />
            )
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
      </SafeAreaView>
    </LoadingScreen>
  )
}

const styles = StyleSheet.create({
  heading: { paddingBottom: 8, paddingHorizontal: GROUP.margin + GROUP.padding, paddingTop: 24 },
  loading: { paddingHorizontal: GROUP.padding, paddingVertical: 4 },
  page: { flex: 1 },
  row: { overflow: 'hidden' },
})
