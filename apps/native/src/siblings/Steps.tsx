import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { router } from 'expo-router'
import { Animated, View } from 'react-native'
import Reanimated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { m } from '../paraglide/messages'
import { ThemedText } from '../theme/ThemedText'
import { useRoll } from '../ui/motion/useRoll'
import { useSpring } from '../ui/motion/useSpring'
import { Step } from './Step'
import { MAX_TEXT_SCALE, styles } from './styles'

type Props = { dark?: boolean; nav?: null | SheetNav; onStep?: (href: string) => void }

/**
 * Stays mounted without siblings, so they fade in only when they arrive late. A step replaces the screen unless told
 * otherwise, so back returns to where the person came from and never walks siblings.
 */
export function Steps({ dark, nav, onStep = router.replace }: Props) {
  const opacity = useSpring(Number(nav != null))
  const rolls = useRoll(nav?.position)
  if (nav == null) return null

  return (
    <Animated.View style={{ alignItems: 'center', flexDirection: 'row', opacity }}>
      <Step dark={dark} direction="previous" onStep={onStep} to={nav.prev} />
      {/* As tall as the buttons: VoiceOver orders by the top edge, and would read it after "Next". */}
      <View accessibilityRole="text" accessible style={{ height: 44, justifyContent: 'center' }}>
        {/* A bar that goes as a whole, as when the window turns, leaves no count behind. */}
        <LayoutAnimationConfig skipExiting>
          <Reanimated.View key={nav.position} {...rolls}>
            <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.text, dark && styles.light]}>
              {m.common_position({ position: nav.position, total: nav.total })}
            </ThemedText>
          </Reanimated.View>
        </LayoutAnimationConfig>
      </View>
      <Step dark={dark} direction="next" onStep={onStep} to={nav.next} />
    </Animated.View>
  )
}
