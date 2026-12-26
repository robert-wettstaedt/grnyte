import { Stack, useIsFocused, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useReader } from '../../account/useReader'
import { useNow } from '../../i18n/ago'
import { useReducedMotion } from '../../loading/reducedMotion'
import { Markdown } from '../../markdown/Markdown'
import { openMedia } from '../../media/open'
import { m } from '../../paraglide/messages'
import { GradeTag } from '../../route/GradeTag'
import { useGradeOf } from '../../settings/useGradeOf'
import { useBarInset } from '../../shell/barInset'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { notYet } from '../../ui/notYet'
import { AscentList } from '../list/AscentList'
import type { TypeFilter as Filter } from '../list/filter'
import { TypeFilter } from '../list/TypeFilter'
import { ascentActions } from '../row/actions'
import { AscentRow } from '../row/AscentRow'
import { ASCENT_TYPES } from '../types'
import { noticeOf } from './notice'
import { useRouteAscents } from './useRouteAscents'

const GAP = { delete: 'ascent-delete', edit: 'ascent-edit', report: 'report' } as const
/** The linked row stays marked this long. */
const MARKED_MS = 2000

/** Everybody's ascents of one route. A link to one ascent opens and marks its row. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function AscentsScreen() {
  const params = useLocalSearchParams<{ ascent?: string; id: string }>()
  const { muted } = useTheme()
  const inset = useBarInset()
  const still = useReducedMotion()
  const reader = useReader()
  const now = useNow()
  const [filter, setFilter] = useState<Filter>('all')
  const read = useRouteAscents(Number(params.id), reader.id, filter)
  const gradeOf = useGradeOf()
  const linked = read.all.find(({ id }) => String(id) === params.ascent)?.uuid
  // Until the reader opens a row, the linked one is open. Another link on the same page starts anew.
  const [open, setOpen] = useState<{ link: string | undefined; uuid: string | undefined }>()
  const openOf = (last: typeof open) => (last == null || last.link !== params.ascent ? linked : last.uuid)
  const expanded = openOf(open)
  // From the latest state: a second quick tap comes before the first one is drawn.
  const toggle = (uuid: string) =>
    setOpen((last) => ({ link: params.ascent, uuid: openOf(last) === uuid ? undefined : uuid }))
  const [faded, setFaded] = useState<string>()
  useEffect(() => {
    if (linked == null || still) return
    const fade = setTimeout(() => setFaded(linked), MARKED_MS)
    return () => clearTimeout(fade)
  }, [linked, still])
  const routeGrade = read.gradeFk == null ? undefined : gradeOf(read.gradeFk)
  const focused = useIsFocused()
  const notice = noticeOf({
    filter,
    onRetry: read.retry,
    onShowAll: () => setFilter('all'),
    others: read.all.length > 0,
    state: read.state,
    what: 'route',
  })
  const count =
    filter === 'all'
      ? m.ascents_count({ count: read.all.length })
      : `${ASCENT_TYPES[filter].label()} · ${m.ascents_filteredCount({ count: read.all.length, matching: read.shown.length })}`
  return (
    <>
      <Stack.Screen options={{ title: m.ascents_title() }} />
      {!read.routeMissing && <TypeFilter choices={read.choices} onChange={setFilter} value={filter} />}
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        <AscentList
          bottom={inset}
          community={read.community}
          header={
            read.routeMissing ? undefined : (
              <View style={styles.head}>
                <ThemedText numberOfLines={2} style={styles.name}>
                  {read.name}
                </ThemedText>
                <View style={styles.line}>
                  {routeGrade != null && read.gradeFk != null && <GradeTag gradeId={read.gradeFk} label={routeGrade} />}
                  {read.all.length > 0 && <Text style={[styles.count, { color: muted }]}>{count}</Text>}
                </View>
              </View>
            )
          }
          loading={read.state === 'loading'}
          mine={read.mine}
          notice={notice && { ...notice, announce: focused }}
          renderRow={(ascent, { first, last }) => (
            <AscentRow
              actions={ascentActions(reader.access, reader.id, ascent)}
              ascent={ascent}
              expanded={ascent.uuid === expanded}
              first={first}
              gradeOf={gradeOf}
              highlight={ascent.uuid === linked && linked !== faded}
              imperial={reader.imperial}
              last={last}
              now={now}
              onAction={(action) => notYet(GAP[action])}
              onClimber={() => notYet('user-page')}
              onMedia={(file) => openMedia(file, read.media)}
              onToggle={() => toggle(ascent.uuid)}
              renderNote={(markdown, preview) => <Markdown markdown={markdown} preview={preview} />}
            />
          )}
          scrollTo={linked}
        />
      </SafeAreaProvider>
    </>
  )
}

const styles = StyleSheet.create({
  count: { fontSize: 13, lineHeight: 18 },
  head: { gap: 4, paddingHorizontal: 16, paddingTop: 12 },
  line: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, minHeight: 18 },
  name: { fontSize: 20, fontWeight: '700', lineHeight: 25 },
})
