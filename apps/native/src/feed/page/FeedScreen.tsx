import { useIsFocused } from 'expo-router'
import { useReader } from '../../account/useReader'
import { useNow } from '../../i18n/ago'
import { useShowOnMap } from '../../map/place/places'
import { Markdown } from '../../markdown/Markdown'
import { openMedia } from '../../media/open'
import { openPage } from '../../pages/onTab'
import { m } from '../../paraglide/messages'
import { useGradeOf } from '../../settings/useGradeOf'
import { useBarInset } from '../../shell/barInset'
import type { ContentNoticeProps } from '../../ui/notice/props'
import { readNotice } from '../../ui/notice/readNotice'
import { notYet } from '../../ui/notYet'
import type { PillOffer } from '../../ui/pill/pill'
import { usePillOffer } from '../../ui/pill/usePillOffer'
import { toaster } from '../../ui/toast/toaster'
import { FeedCard } from '../card/FeedCard'
import type { Target } from '../card/target'
import { useFeed } from '../data/useFeed'
import { FeedList } from './FeedList'
import { endOf } from './items'
import { useTop } from './useTop'

const LOADING: PillOffer = { kind: 'syncing' }

/** The feed of the reader's regions. It stands inside a `SafeAreaProvider` of its page, whose insets include the bars. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function FeedScreen() {
  const inFront = useIsFocused()
  const { atTop, away, list, toTop, whenReached } = useTop()
  const feed = useFeed({ away, inFront })
  const now = useNow()
  const reader = useReader()
  const gradeOf = useGradeOf()
  const showOnMap = useShowOnMap()
  // By name, or the compiler takes all of `feed`, and each message of a sync draws every entry again.
  const { loadOlder, newCount, react: save, retry, state, views } = feed

  if (away && state !== 'shown') atTop()
  // What is new comes in at the top only, so that nothing moves under what one reads.
  whenReached(feed.acknowledge)
  usePillOffer(feed.arriving ? LOADING : undefined)
  usePillOffer(
    newCount > 0
      ? { icon: 'arrow-up-down', kind: 'action', label: m.feed_newActivity({ count: newCount }), onPress: toTop }
      : undefined,
  )

  const notice: ContentNoticeProps | undefined =
    state === 'empty'
      ? { description: m.feed_emptyBody(), icon: 'feed', title: m.feed_empty() }
      : state === 'failed' || state === 'notDownloaded'
        ? readNotice(state, retry)
        : undefined
  const follow = (target: Target) => {
    if ('gap' in target) return notYet(target.gap)
    if ('page' in target) return openPage(target.page)
    showOnMap(target.place)
  }
  const react = (eventId: number, emoji: string | undefined) =>
    void save(eventId, emoji).catch((cause: unknown) => {
      console.error('[feed] reaction not stored', cause)
      toaster.create({ title: m.error_generic_title(), type: 'error' })
    })
  return (
    <FeedList
      bottom={useBarInset()}
      end={endOf(feed)}
      list={list}
      loading={state === 'loading'}
      notice={notice && { ...notice, announce: inFront }}
      now={now}
      onOlder={loadOlder}
      onRetry={retry}
      renderEntry={(view, last) => (
        <FeedCard
          gradeOf={gradeOf}
          imperial={reader.imperial}
          last={last}
          now={now}
          onFollow={follow}
          onMedia={(file) =>
            openMedia(
              file,
              views.flatMap(({ files }) => files),
            )
          }
          onPerson={() => notYet('user-page')}
          onReact={react}
          onRoute={(id) => openPage(`/routes/${id}`)}
          renderNote={(markdown, preview) => <Markdown markdown={markdown} preview={preview} />}
          view={view}
        />
      )}
      views={views}
    />
  )
}
