import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { calendarDay } from '@grnyte/shared/i18n/relativeTime'
import { useState, type ComponentProps, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { SafeAreaView } from 'react-native-safe-area-context'
import { RowPlaceholders } from '../../loading/row/RowPlaceholders'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { useTheme } from '../../theme/useTheme'
import { COLUMN } from '../../ui/column'
import { GROUP } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { ContentNotice } from '../../ui/notice/ContentNotice'
import type { ContentNoticeProps } from '../../ui/notice/props'
import { useNoticeRoom } from '../../ui/notice/useNoticeRoom'
import type { FeedEntity } from '../ascent/entity'
import { DayHeading } from './DayHeading'
import { FeedEnd } from './FeedEnd'
import { listItems } from './items'
import type { useTop } from './useTop'

interface Props extends ComponentProps<typeof FeedEnd> {
  /** The room the content leaves free at its end, for the bar. */
  bottom?: number
  list: ReturnType<typeof useTop>['list']
  loading?: boolean
  /** Why there are no entries, in their place. */
  notice?: ContentNoticeProps
  now: number
  renderEntry: (view: EventCardView<FeedEntity>, last: boolean) => ReactNode
  views: readonly EventCardView<FeedEntity>[]
}

/** The entries of the feed under a heading for each day, or why there are none. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function FeedList({ bottom = 0, list, loading = false, notice, now, renderEntry, views, ...end }: Props) {
  const { background } = useTheme()
  const room = useNoticeRoom()
  const { fadeInLate, spring } = useLayoutMotion()
  // Only what is newer than the first entries fades in, never one that the list draws because it was scrolled to.
  const [since, setSince] = useState(Infinity)
  if (since === Infinity && views.length > 0) setSince(views[0].createdAt)
  return (
    <LoadingScreen>
      {/* Measures itself: beside Android's rail nothing is left to keep clear of. */}
      <SafeAreaView edges={['left', 'right']} style={[styles.page, { backgroundColor: background }]}>
        <Animated.FlatList
          {...list}
          contentContainerStyle={[COLUMN, { paddingBottom: bottom }, notice && room]}
          contentInsetAdjustmentBehavior="automatic"
          data={loading || notice ? [] : listItems(views)}
          itemLayoutAnimation={spring}
          // A list of its own while it loads: the first entries then take the placeholders' place at once.
          key={String(loading)}
          keyExtractor={(item) => item.key}
          ListEmptyComponent={
            loading ? (
              <>
                <DayHeading day={undefined} now={now} />
                <View style={styles.loading}>
                  <RowPlaceholders lead="avatar" />
                </View>
              </>
            ) : (
              notice && <ContentNotice {...notice} />
            )
          }
          ListFooterComponent={<FeedEnd {...end} />}
          // Android would cut off entries below a new, shorter end at once, before they have moved up.
          removeClippedSubviews={false}
          renderItem={({ item }) => {
            const isNew = 'day' in item ? item.day > calendarDay(since) : item.view.createdAt > since
            return (
              <Animated.View entering={isNew ? fadeInLate : undefined}>
                {'day' in item ? <DayHeading day={item.day} now={now} /> : renderEntry(item.view, item.last)}
              </Animated.View>
            )
          }}
        />
      </SafeAreaView>
    </LoadingScreen>
  )
}

const styles = StyleSheet.create({
  loading: { paddingHorizontal: GROUP.margin, paddingVertical: 12 },
  page: { flex: 1 },
})
