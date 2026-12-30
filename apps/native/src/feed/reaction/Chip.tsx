import type { ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, useWindowDimensions, View, type PressableProps } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../loading/reducedMotion'
import { tintWash } from '../../theme/roles'
import { useTheme } from '../../theme/useTheme'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import { onNextFrame } from '../../ui/press/onNextFrame'
import { useButtonPress } from '../../ui/press/useButtonPress'

interface Props extends Omit<
  PressableProps,
  'android_ripple' | 'children' | 'hitSlop' | 'onPressIn' | 'onPressOut' | 'style'
> {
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

/** Each in its own color without any of it: "transparent" would blend through black. Android's colors end in their alpha. */
const groundsOf = ({ border, fill, selected, tint }: ReturnType<typeof useTheme>) =>
  ANDROID
    ? {
        own: { backgroundColor: selected, borderColor: selected },
        plain: { backgroundColor: `${selected.slice(0, 7)}00`, borderColor: border },
      }
    : {
        own: { backgroundColor: tintWash(tint), borderColor: tint },
        plain: { backgroundColor: fill, borderColor: `${tint}00` },
      }

/** The shape every part of a reaction bar has: a capsule on iOS, Material's chip on Android. */
export function Chip({ children, look, onLayout, onPress, ...props }: Props) {
  const grounds = groundsOf(useTheme())
  const { fontScale } = useWindowDimensions()
  const motion = useLayoutMotion()
  const still = useReducedMotion()
  const button = useButtonPress()
  return (
    <Animated.View entering={motion.fadeInLate} exiting={motion.fadeOutFast} layout={motion.spring} onLayout={onLayout}>
      {/* No `PressableButton`: the ground answers too. It is a view of its own, or each step of its color would build
        Android's ripple anew. */}
      <Animated.View hitSlop={SLOP} style={button.look}>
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
            {...props}
            {...button.press}
            accessibilityRole="button"
            hitSlop={INNER_SLOP}
            onPress={onNextFrame(onPress)}
            style={[
              styles.content,
              look === 'reads' && styles.reads,
              { minHeight: Math.max(HEIGHT - 2 * BORDER, LINE * fontScale) },
            ]}
          >
            {children}
            {/* Android starts the ripple where the finger is in the child it touched, so one child covers all. */}
            <View collapsable={false} style={StyleSheet.absoluteFill} />
          </Pressable>
        </Animated.View>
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
