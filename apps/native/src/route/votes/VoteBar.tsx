import { barHeight } from '@grnyte/shared/entities/guidebook/grade/range'
import { getGradeColor } from '@grnyte/shared/theme/colors'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../loading/reducedMotion'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { GradePill } from '../../ui/pill/GradePill'
import { BADGE_GROWS, type Column } from './columns'

interface Props extends Column {
  /** Its grade stands below it. */
  badge: boolean
  /** Another bar is selected. */
  dimmed: boolean
  onPress: () => void
  selected: boolean
  tallest: number
  textScale: number
}

const TALLEST = 104
/** The number above a bar. */
const LINE = 18

/** One grade's votes: the number, the bar and the grade. The whole column takes the tap, also above a low bar. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the GradeVotes stories
export function VoteBar({ badge, count, dimmed, id, label, onPress, selected, tallest, textScale }: Props) {
  const still = useReducedMotion()
  const empty = count === 0
  return (
    <Pressable
      accessibilityElementsHidden={empty}
      accessibilityLabel={empty ? undefined : `${label}: ${m.routes_gradeVotes({ count })}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      // Both, or a keyboard on Android stops at the empty place.
      accessible={!empty}
      disabled={empty}
      focusable={!empty}
      importantForAccessibility={empty ? 'no-hide-descendants' : 'yes'}
      onPress={onPress}
      style={styles.column}
    >
      <Animated.View
        style={[
          styles.bar,
          { height: TALLEST + LINE * textScale, opacity: dimmed ? 0.4 : 1 },
          { transitionDuration: still ? 0 : 200, transitionProperty: 'opacity' },
        ]}
      >
        {!empty && (
          <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} numberOfLines={1} style={styles.count}>
            {count}
          </ThemedText>
        )}
        <View
          style={[
            styles.fill,
            { backgroundColor: getGradeColor(id), height: (barHeight(count, tallest) / 100) * TALLEST },
          ]}
        />
      </Animated.View>
      <View style={[styles.foot, { height: 20 * Math.min(textScale, BADGE_GROWS) }]}>
        {badge && <GradePill gradeId={id} grows={BADGE_GROWS} label={label} />}
      </View>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  bar: { justifyContent: 'flex-end' },
  column: { flex: 1 },
  count: { fontSize: 12, fontVariant: ['tabular-nums'], lineHeight: LINE, marginHorizontal: -8, textAlign: 'center' },
  fill: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  // A badge is wider than a narrow column and reaches over its neighbours, which have none then.
  foot: { alignItems: 'center', marginHorizontal: -40, marginTop: 6 },
})
