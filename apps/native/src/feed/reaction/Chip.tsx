import type { ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, useWindowDimensions, type PressableProps } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../loading/reducedMotion'
import { TINT_WASH } from '../../theme/roles'
import { useTheme } from '../../theme/useTheme'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'

interface Props extends Omit<PressableProps, 'android_ripple' | 'children' | 'hitSlop' | 'style'> {
  children: ReactNode
  /** Without a ground it only reads. */
  look: 'own' | 'plain' | 'reads'
}

const ANDROID = Platform.OS === 'android'
const HEIGHT = 32
const BORDER = ANDROID ? 1 : 1.5
/** What a finger needs, by the platform's guidelines. */
const TARGET = ANDROID ? 48 : 44
/** Between two rows of chips, so that their targets do not overlap. */
export const ROW_GAP = TARGET - HEIGHT
const SLOP = { bottom: ROW_GAP / 2, top: ROW_GAP / 2 }
/** The button itself starts inside the border. */
const INNER_SLOP = { bottom: ROW_GAP / 2 + BORDER, left: BORDER, right: BORDER, top: ROW_GAP / 2 + BORDER }
/** The line of an emoji, which grows with the text. The button to react is as high, whose icon is smaller. */
export const LINE = 22
const WASH = Math.round(TINT_WASH * 255).toString(16)

/** The shape every part of a reaction bar has: a capsule on iOS, Material's chip on Android. */
export function Chip({ children, look, onLayout, ...press }: Props) {
  const { border, fill, selected, tint } = useTheme()
  const { fontScale } = useWindowDimensions()
  const motion = useLayoutMotion()
  const still = useReducedMotion()
  // Each in its own color without any of it: "transparent" would blend through black. Android's colors end in their alpha.
  const grounds = ANDROID
    ? {
        own: { backgroundColor: selected, borderColor: selected },
        plain: { backgroundColor: `${selected.slice(0, 7)}00`, borderColor: border },
      }
    : {
        own: { backgroundColor: `${tint}${WASH}`, borderColor: tint },
        plain: { backgroundColor: fill, borderColor: `${tint}00` },
      }
  return (
    <Animated.View entering={motion.fadeInLate} exiting={motion.fadeOutFast} layout={motion.spring} onLayout={onLayout}>
      {/* Android's ripple keeps to a parent's round corners, never to its own. */}
      <Animated.View
        hitSlop={SLOP}
        style={[
          styles.chip,
          look !== 'reads' && [
            grounds[look],
            { transitionDuration: still ? 0 : 150, transitionProperty: ['backgroundColor', 'borderColor'] },
          ],
        ]}
      >
        <Pressable
          {...press}
          accessibilityRole="button"
          android_ripple={{ color: selected }}
          hitSlop={INNER_SLOP}
          style={({ pressed }) => [
            styles.content,
            look === 'reads' && styles.reads,
            { minHeight: Math.max(HEIGHT - 2 * BORDER, LINE * fontScale), opacity: pressed && !ANDROID ? 0.6 : 1 },
          ]}
        >
          {children}
        </Pressable>
      </Animated.View>
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  chip: {
    borderColor: 'transparent',
    // More than any height it grows to with the text.
    borderRadius: ANDROID ? 8 : 100,
    borderWidth: BORDER,
    overflow: 'hidden',
  },
  content: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 6,
    justifyContent: 'center',
    minWidth: TARGET - 2 * BORDER,
    paddingHorizontal: 10,
  },
  // Without a ground it ends where the bar does.
  reads: { justifyContent: 'flex-end', paddingRight: 0 },
})
