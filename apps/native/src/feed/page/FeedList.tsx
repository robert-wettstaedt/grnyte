import { calendarDay } from '@grnyte/shared/i18n/relativeTime'
import { useState, type ComponentProps, type ReactElement, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { RowPlaceholders } from '../../loading/row/RowPlaceholders'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { COLUMN } from '../../ui/column'
import { GROUP, useCardColors } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { ContentNotice } from '../../ui/notice/ContentNotice'
import type { ContentNoticeProps } from '../../ui/notice/props'
import { useNoticeRoom } from '../../ui/notice/useNoticeRoom'
import { EntryCard } from '../card/EntryCard'
import { DayHeading } from './DayHeading'
import { FeedEnd } from './FeedEnd'
import { listItems, type Dated } from './items'
import type { useTop } from './useTop'

interface Props<View extends Dated> {
  /** The room the content leaves free at its end, for the bar. */
  bottom?: number
  /** What stands below the last entry. */
  end?: ComponentProps<typeof FeedEnd>
  /** Above the entries, or above what stands in their place. */
  header?: ReactElement
  /** Whether entries that come in above leave what one looks at in place. */
  keepsPlace?: boolean
  list?: ReturnType<typeof useTop>['list']
  loading?: boolean
  /** Why there are no entries, in their place. */
  notice?: ContentNoticeProps
  now: number
  renderEntry: (view: View) => ReactNode
  views: readonly View[]
}

/** The entries of the feed or the inbox under a heading for each day, or why there are none. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function FeedList<View extends Dated>({
  bottom = 0,
  end,
  header,
  keepsPlace = false,
  list,
  loading = false,
  notice,
  now,
  renderEntry,
  views,
}: Props<View>) {
  const { page } = useCardColors()
  const room = useNoticeRoom()
  // Inside the list: around it, iOS would end the blur of the header at these edges too.
  const { left, right } = useSafeAreaInsets()
  const { fadeInLate, spring } = useLayoutMotion()
  // Only what is newer than the first entries fades in, never one that the list draws because it was scrolled to.
  const [since, setSince] = useState(Infinity)
  if (since === Infinity && views.length > 0) setSince(views[0].createdAt)
  return (
    <LoadingScreen>
      {/* Not collapsed: iOS finds the list for its bars only down the first child of each view. */}
      <View collapsable={false} style={[styles.page, { backgroundColor: page }]}>
        <Animated.FlatList
          {...list}
          contentContainerStyle={[
            COLUMN,
            { maxWidth: COLUMN.maxWidth + left + right, paddingBottom: bottom, paddingLeft: left, paddingRight: right },
            notice && room,
          ]}
          contentInsetAdjustmentBehavior="automatic"
          data={loading || notice ? [] : listItems(views)}
          // Android would let every entry jump and spring back to its place.
          itemLayoutAnimation={keepsPlace ? undefined : spring}
          // A list of its own while it loads: the first entries then take the placeholders' place at once.
          key={String(loading)}
          keyExtractor={(item) => item.key}
          ListEmptyComponent={
            loading ? (
              <>
                <DayHeading day={undefined} now={now} />
                {[0, 1, 2].map((index) => (
                  <EntryCard key={index}>
                    <View style={styles.loading}>
                      <RowPlaceholders count={1} lead="avatar" />
                    </View>
                  </EntryCard>
                ))}
              </>
            ) : (
              notice && <ContentNotice {...notice} />
            )
          }
          ListFooterComponent={end && <FeedEnd {...end} />}
          ListHeaderComponent={header}
          maintainVisibleContentPosition={keepsPlace ? KEPT : undefined}
          // Android would cut off entries below a new, shorter end at once, before they have moved up.
          removeClippedSubviews={false}
          renderItem={({ item }) => {
            const isNew = 'day' in item ? item.day > calendarDay(since) : item.view.createdAt > since
            return (
              <Animated.View entering={isNew ? fadeInLate : undefined}>
                {'day' in item ? <DayHeading day={item.day} now={now} /> : renderEntry(item.view)}
              </Animated.View>
            )
          }}
        />
      </View>
    </LoadingScreen>
  )
}

const KEPT = { minIndexForVisible: 0 }

const styles = StyleSheet.create({
  // With the room of a row as high as the head of an entry.
  loading: { paddingHorizontal: GROUP.padding, paddingVertical: 4 },
  page: { flex: 1 },
})
