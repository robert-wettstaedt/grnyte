import { StyleSheet } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { useRoll } from '../../ui/motion/useRoll'
import { GradePill } from '../../ui/pill/GradePill'
import type { Column } from '../chart/columns'

interface Props {
  all: number
  selected?: Column
  /** What the number counts, such as "12 votes". `chosen` for the number of one grade. */
  words: (count: number, chosen: boolean) => string
}

/** All that a chart counts, or what the selected grade has, behind its badge. Rolls up or down as the number does. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the GradeVotes stories
export function VoteCount({ all, selected, words }: Props) {
  const { muted } = useTheme()
  const count = selected?.count ?? all
  // Between two grades with as many votes, the higher grade counts as more.
  const rolls = useRoll(count + (selected?.id ?? 0) / 1000)
  return (
    // A chart that goes as a whole leaves no count behind.
    <LayoutAnimationConfig skipExiting>
      <Animated.View key={selected?.id ?? 'all'} {...rolls} style={styles.count}>
        {selected && <GradePill gradeId={selected.id} grows={MAX_TEXT_SCALE} label={selected.label} />}
        <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} numberOfLines={1} style={[styles.votes, { color: muted }]}>
          {words(count, selected != null)}
        </ThemedText>
      </Animated.View>
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  count: { alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: 8 },
  votes: { flexShrink: 1, fontSize: 15, fontVariant: ['tabular-nums'], lineHeight: 20 },
})
