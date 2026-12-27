import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { gradeLabel } from '@grnyte/shared/entities/guidebook/grade/label'
import { useState } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { LARGE_TEXT, MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { GROUP, groupRow } from '../../ui/group'
import { GradePill } from '../../ui/pill/GradePill'
import { columnsOf } from './columns'
import { VoteBars } from './VoteBars'
import { VoteCount } from './VoteCount'

interface Props {
  /** Votes per grade id, at least one. */
  countByGrade: ReadonlyMap<number, number>
  /** Low to high. */
  grades: Grade[]
  /** The grade the route was created with. */
  original?: number
  scale: GradingScale
}

/** Above this the count stands below the title: the longest title and count need more than a narrow phone has. */
const STACKED = 1.2

/** The grades climbers gave a route: how many votes each one got, and the grade it started with. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the GradeVotes stories
export function GradeVotes({ countByGrade, grades, original, scale }: Props) {
  const { border, surface } = useTheme()
  const { fontScale } = useWindowDimensions()
  const [selected, setSelected] = useState<number>()
  const columns = columnsOf(grades, scale, countByGrade)
  const shown = columns.find(({ count, id }) => count > 0 && id === selected)
  return (
    <View style={{ gap: 8 }}>
      {/* Set by the text size, never by what fits: the chart would jump when a tap makes the count longer. */}
      <View style={[styles.heading, fontScale > STACKED ? styles.column : styles.row]}>
        <ThemedText accessibilityRole="header" style={styles.title}>
          {m.routes_gradeOpinions()}
        </ThemedText>
        <VoteCount all={columns.reduce((sum, { count }) => sum + count, 0)} selected={shown} />
      </View>
      <View style={[groupRow(true, true), { backgroundColor: surface }]}>
        {original != null && (
          <View
            accessible
            style={[
              styles.original,
              fontScale > LARGE_TEXT ? styles.column : styles.row,
              { borderBottomColor: border },
            ]}
          >
            <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.words}>
              {m.routes_originalGrade()}
            </ThemedText>
            <GradePill gradeId={original} grows={MAX_TEXT_SCALE} label={gradeLabel(grades, scale, original)} />
          </View>
        )}
        <View style={{ padding: GROUP.padding }}>
          <VoteBars
            columns={columns}
            onPress={(id) => setSelected(id === selected ? undefined : id)}
            selected={shown?.id}
          />
        </View>
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  column: { alignItems: 'flex-start', gap: 4, justifyContent: 'center' },
  heading: { marginHorizontal: GROUP.margin },
  original: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    marginHorizontal: GROUP.padding,
    minHeight: 48,
    paddingVertical: 8,
  },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  title: { flexShrink: 1, fontSize: 17, fontWeight: '600', lineHeight: 22 },
  words: { flexShrink: 1, fontSize: 17 },
})
