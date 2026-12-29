import { barHeight } from '@grnyte/shared/entities/guidebook/grade/range'
import { getGradeColor } from '@grnyte/shared/theme/colors'
import { Pressable, StyleSheet, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../loading/reducedMotion'
import { ThemedText } from '../../theme/ThemedText'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { GradePill } from '../../ui/pill/GradePill'
import type { Column } from './columns'
import { BADGE_GROWS, GAP } from './marks'

interface Props extends Column {
  /** Its grade stands below it. */
  badge: boolean
  /** Another bar is selected. */
  dimmed: boolean
  /** Its count stands above it. */
  numbered: boolean
  onPress: () => void
  selected: boolean
  /** How far its grade moves sideways to stay in the card. */
  shift: number
  /** A finger moves over the chart: numbers and grades follow it at once. */
  sliding: boolean
  tallest: number
  textScale: number
  words: (count: number) => string
}

const TALLEST = 104
/** The number above a bar. */
const BAR_LINE = 18
/** The grade below a bar. */
const FOOT = { gap: 6, height: 20 }

const barArea = (textScale: number) => TALLEST + BAR_LINE * textScale
const footHeight = (textScale: number) => FOOT.height * Math.min(textScale, BADGE_GROWS)

/** As high as every column of a chart, for the place it takes. */
export const columnHeight = (textScale: number) => barArea(textScale) + FOOT.gap + footHeight(textScale)

/** One grade: the number, the bar and the grade. The whole column takes the tap, also above a low bar. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by the GradeBars stories
export function GradeBar({
  badge,
  count,
  dimmed,
  id,
  label,
  numbered,
  onPress,
  selected,
  shift,
  sliding,
  tallest,
  textScale,
  words,
}: Props) {
  const still = useReducedMotion()
  const { fadeIn, fadeOut, spring } = useLayoutMotion()
  const empty = count === 0
  const mark = sliding ? {} : { entering: fadeIn, exiting: fadeOut }
  return (
    // The number of the selected bar can be wider than the bar. It lies in front of its dimmed neighbours.
    <Animated.View
      entering={fadeIn}
      exiting={fadeOut}
      layout={spring}
      style={[styles.column, { zIndex: selected ? 1 : 0 }]}
    >
      <Pressable
        accessibilityElementsHidden={empty}
        accessibilityLabel={empty ? undefined : `${label}: ${words(count)}`}
        accessibilityRole="button"
        accessibilityState={{ selected }}
        // Both, or a keyboard on Android stops at the empty place.
        accessible={!empty}
        focusable={!empty}
        hitSlop={{ left: GAP / 2, right: GAP / 2 }}
        importantForAccessibility={empty ? 'no-hide-descendants' : 'yes'}
        onPress={onPress}
      >
        <Animated.View
          style={[
            styles.bar,
            { height: barArea(textScale), opacity: dimmed ? 0.4 : 1 },
            { transitionDuration: still || selected ? 0 : 200, transitionProperty: 'opacity' },
          ]}
        >
          {numbered && !empty && (
            <Animated.View {...mark} layout={spring} pointerEvents="none" style={styles.count}>
              <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} numberOfLines={1} style={styles.number}>
                {count}
              </ThemedText>
            </Animated.View>
          )}
          <Animated.View
            layout={spring}
            style={[
              styles.fill,
              { backgroundColor: getGradeColor(id), height: (barHeight(count, tallest) / 100) * TALLEST },
            ]}
          />
        </Animated.View>
        <View style={[styles.foot, { height: footHeight(textScale) }]}>
          {badge && (
            <Animated.View {...mark} layout={spring} style={{ left: shift }}>
              <GradePill gradeId={id} grows={BADGE_GROWS} label={label} />
            </Animated.View>
          )}
        </View>
      </Pressable>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  bar: { justifyContent: 'flex-end' },
  column: { flex: 1 },
  // A fixed width: a box that grows with its bar draws its text off center until it is there.
  // It reaches over the neighbours, so it takes no taps.
  count: { alignSelf: 'center', width: 80 },
  fill: { borderTopLeftRadius: 4, borderTopRightRadius: 4 },
  // A badge is wider than a narrow column and reaches over its neighbours, which have none then.
  foot: { alignItems: 'center', marginHorizontal: -40, marginTop: FOOT.gap },
  number: { fontSize: 12, fontVariant: ['tabular-nums'], lineHeight: BAR_LINE, textAlign: 'center' },
})
