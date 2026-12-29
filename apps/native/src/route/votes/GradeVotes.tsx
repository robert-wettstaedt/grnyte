import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { gradeLabel } from '@grnyte/shared/entities/guidebook/grade/label'
import { useState, type ComponentProps } from 'react'
import { StyleSheet, useWindowDimensions, View } from 'react-native'
import { Placeholder } from '../../loading/Placeholder'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { LARGE_TEXT, MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { GROUP, groupRow, SEPARATOR, useGroupColors } from '../../ui/group'
import { GradePill } from '../../ui/pill/GradePill'
import { columnsOf } from '../chart/columns'
import { GradeBars } from '../chart/GradeBars'
import { SectionHeading } from '../section/SectionHeading'
import { SectionNote } from '../section/SectionNote'
import { VoteCount } from './VoteCount'

interface Props {
  /** Votes per grade id. */
  countByGrade: ReadonlyMap<number, number>
  /** Low to high. */
  grades: Grade[]
  /** The votes, the grades or the scale are still on their way. */
  loading?: boolean
  /** Why the votes are not known, in the chart's place. */
  note?: ComponentProps<typeof SectionNote>
  /** The grade the route was created with. */
  original?: number
  scale: GradingScale
}

/** Votes that fill the height: one vote alone stays a low bar. */
const FULL = 4

/** The grades climbers gave a route: how many votes each one got, and the grade it started with. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the GradeVotes stories
export function GradeVotes({ countByGrade, grades, loading = false, note, original, scale }: Props) {
  const { border } = useTheme()
  const { group } = useGroupColors()
  const { fontScale } = useWindowDimensions()
  const [selected, setSelected] = useState<number>()
  const columns = columnsOf(grades, scale, countByGrade)
  const all = columns.reduce((sum, { count }) => sum + count, 0)
  const shown = columns.find(({ count, id }) => count > 0 && id === selected)
  return (
    <>
      <SectionHeading title={m.routes_gradeOpinions()}>
        {!loading && note == null && all > 0 && <VoteCount all={all} selected={shown} />}
      </SectionHeading>
      {original != null && (
        <View
          accessible
          style={[
            groupRow(true, false),
            styles.original,
            fontScale > LARGE_TEXT ? styles.column : styles.row,
            { backgroundColor: group },
          ]}
        >
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.words}>
            {m.routes_originalGrade()}
          </ThemedText>
          {!loading && grades.length > 0 && (
            <GradePill gradeId={original} grows={MAX_TEXT_SCALE} label={gradeLabel(grades, scale, original)} />
          )}
          {SEPARATOR && <View style={[SEPARATOR, { backgroundColor: border, left: GROUP.padding }]} />}
        </View>
      )}
      <View style={[groupRow(original == null, true), { backgroundColor: group }]}>
        {loading ? (
          <Placeholder style={styles.loading} />
        ) : note != null || all === 0 ? (
          <SectionNote {...(note ?? { title: m.routes_noOpinions() })} />
        ) : (
          <View style={{ padding: GROUP.padding }}>
            <GradeBars
              columns={columns}
              full={FULL}
              onSelect={(column) => setSelected(column?.id)}
              selected={shown?.id}
              words={(count) => m.routes_gradeVotes({ count })}
            />
          </View>
        )}
      </View>
    </>
  )
}

const styles = StyleSheet.create({
  column: { alignItems: 'flex-start', gap: 4, justifyContent: 'center' },
  loading: { borderRadius: 8, height: 96, margin: GROUP.padding },
  original: {
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 8,
  },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, justifyContent: 'space-between' },
  words: { flexShrink: 1, fontSize: 17 },
})
