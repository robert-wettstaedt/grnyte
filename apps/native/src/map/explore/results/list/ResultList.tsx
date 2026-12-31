import { useState } from 'react'
import { ActivityIndicator, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import type { AscentType } from '../../../../ascents/types'
import { HOLD_MS } from '../../../../loading/Placeholder'
import { LoadingScreen } from '../../../../loading/screen/LoadingScreen'
import { useBuildSteps } from '../../../../loading/useBuildSteps'
import { useLater } from '../../../../loading/useLater'
import { m } from '../../../../paraglide/messages'
import type { GradeOf } from '../../../../settings/useGradeOf'
import { ThemedText } from '../../../../theme/ThemedText'
import { useTheme } from '../../../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../../../ui/a11y/textScale'
import { SearchNotice } from '../../../../ui/notice/SearchNotice'
import type { Result, stateOf } from '../find'
import { LAST_STEP, rowsAt, SHOWN } from '../shown'
import { ResultWaiting } from '../waiting/ResultWaiting'
import { ResultRow } from './ResultRow'

interface Props {
  /** Reads out that nothing was found. */
  announce?: boolean
  /** A grade as it reads in the reader's scale. */
  gradeOf: GradeOf
  /** Left out where a title above already says what this is. */
  heading?: boolean
  onOpen: (result: Result) => void
  /** The answer is not for the text in the field yet. */
  pending?: boolean
  /** The text that `results` answer. */
  query: string
  results: readonly Result[]
  /** Whether the reader had scrolled this list: it goes back there, and needs all its rows for it. */
  scrolled?: () => boolean
  state: Exclude<ReturnType<typeof stateOf>, 'recents'>
  /** How the reader did on each route, by its id. */
  types: ReadonlyMap<number, AscentType>
}

/** What a search found, best first, or why there is nothing. It scrolls with whatever holds it. */
export function ResultList({
  announce = false,
  gradeOf,
  heading = true,
  onOpen,
  pending = false,
  query,
  results,
  scrolled,
  state,
  types,
}: Props) {
  const { muted } = useTheme()
  const busy = useLater(pending ? 'busy' : '', HOLD_MS) !== '' && pending
  const { height } = useWindowDimensions()
  const [start] = useState(() => (scrolled?.() ? LAST_STEP : 0))
  // Not while the next answer is awaited: rows out of view would hold up the typing.
  const rows = rowsAt(useBuildSteps(query, state === 'results' && !pending, LAST_STEP, start), height)
  // Spoken where it stands for the whole answer: the count beside the rows is announced.
  const note = (words: string, live = true) => (
    <Text
      accessibilityLiveRegion={live ? 'polite' : 'none'}
      maxFontSizeMultiplier={MAX_TEXT_SCALE}
      style={[styles.note, { color: muted }]}
    >
      {words}
    </Text>
  )
  if (state === 'waiting' || state === 'syncing')
    return (
      <LoadingScreen>
        <ResultWaiting />
      </LoadingScreen>
    )
  if (state === 'none')
    return (
      <View>
        <SearchNotice announce={announce && !pending} query={query} />
        {/* Over the words, not above them: they do not move for a slow answer. */}
        {busy && <ActivityIndicator color={muted} size="small" style={styles.over} />}
      </View>
    )
  return (
    <>
      {heading && (
        <View style={styles.head}>
          <ThemedText accessibilityRole="header" maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.title}>
            {m.search_topResults()}
          </ThemedText>
          {busy && <ActivityIndicator color={muted} size="small" />}
        </View>
      )}
      {results.slice(0, rows).map((result, index) => (
        <ResultRow
          grade={gradeOf(result.gradeFk)}
          key={`${result.kind}-${result.id}`}
          last={index === Math.min(results.length, SHOWN) - 1}
          onPress={() => onOpen(result)}
          result={result}
          type={result.kind === 'route' ? types.get(result.id) : undefined}
        />
      ))}
      {rows === SHOWN &&
        results.length > SHOWN &&
        note(m.filter_firstAscensionistsMore({ count: results.length - SHOWN }), false)}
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
})
