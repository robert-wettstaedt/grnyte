import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { useLater } from '../../../loading/useLater'
import { m } from '../../../paraglide/messages'
import { ThemedText } from '../../../theme/ThemedText'
import { useTheme } from '../../../theme/useTheme'
import { SearchNotice } from '../../../ui/notice/SearchNotice'
import { notYet } from '../../../ui/notYet'
import type { Result, stateOf } from './find'
import { ResultRow } from './ResultRow'

interface Props {
  /** Reads out that nothing was found. */
  announce?: boolean
  /** A grade as it reads in the reader's scale. */
  gradeOf: (gradeFk: number) => string | undefined
  /** Left out where a title above already says what this is. */
  heading?: boolean
  /** Never called for a route: its page is not built. */
  onOpen: (result: Result) => void
  /** The answer is not for the text in the field yet. */
  pending?: boolean
  /** The text that `results` answer. */
  query: string
  results: readonly Result[]
  state: Exclude<ReturnType<typeof stateOf>, 'recents'>
}

/** More than this is not a list anyone reads: the text gets longer instead. */
const SHOWN = 50
/** An answer that comes sooner than this shows no waiting. */
const BLINK_MS = 300

/** What a search found, best first, or why there is nothing. It scrolls with whatever holds it. */
export function ResultList({
  announce = false,
  gradeOf,
  heading = true,
  onOpen,
  pending = false,
  query,
  results,
  state,
}: Props) {
  const { muted } = useTheme()
  const busy = useLater(pending ? 'busy' : '', BLINK_MS) !== '' && pending
  const shown = results.slice(0, SHOWN)
  // Spoken where it stands for the whole answer: the count beside the rows is announced.
  const note = (words: string, live = true) => (
    <Text accessibilityLiveRegion={live ? 'polite' : 'none'} style={[styles.note, { color: muted }]}>
      {words}
    </Text>
  )
  if (state === 'waiting') return busy ? <ActivityIndicator color={muted} style={styles.waiting} /> : null
  if (state === 'syncing' || state === 'none')
    return (
      <View>
        {state === 'none' ? <SearchNotice announce={announce && !pending} query={query} /> : note(m.common_syncing())}
        {/* Over the words, not above them: they do not move for a slow answer. */}
        {busy && <ActivityIndicator color={muted} size="small" style={styles.over} />}
      </View>
    )
  return (
    <>
      {heading && (
        <View style={styles.head}>
          <ThemedText accessibilityRole="header" style={styles.title}>
            {m.search_topResults()}
          </ThemedText>
          {busy && <ActivityIndicator color={muted} size="small" />}
        </View>
      )}
      {shown.map((result, index) => (
        <ResultRow
          grade={result.gradeFk == null ? undefined : gradeOf(result.gradeFk)}
          key={`${result.kind}-${result.id}`}
          last={index === shown.length - 1}
          onPress={() => (result.kind === 'route' ? notYet('route-page') : onOpen(result))}
          result={result}
        />
      ))}
      {results.length > SHOWN && note(m.filter_firstAscensionistsMore({ count: results.length - SHOWN }), false)}
    </>
  )
}

const styles = StyleSheet.create({
  head: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingBottom: 4,
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  note: { fontSize: 15, lineHeight: 20, paddingHorizontal: 16, paddingVertical: 16 },
  over: { position: 'absolute', right: 16, top: 12 },
  title: { fontSize: 17, fontWeight: '600' },
  waiting: { paddingVertical: 24 },
})
