import en from '@grnyte/shared/messages/en'
import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { Animated, View } from 'react-native'
import { ThemedText } from '../theme/ThemedText'
import { useSpring } from '../ui/motion/useSpring'
import { Step } from './Step'
import { MAX_TEXT_SCALE, styles } from './styles'

/** Stays mounted without siblings, so they fade in only when they arrive late. */
export function Steps({ nav }: { nav?: null | SheetNav }) {
  const opacity = useSpring(Number(nav != null))
  if (nav == null) return null

  return (
    <Animated.View style={{ alignItems: 'center', flexDirection: 'row', opacity }}>
      <Step direction="previous" to={nav.prev} />
      {/* As tall as the buttons: VoiceOver orders by the top edge, and would read it after "Next". */}
      <View accessibilityRole="text" accessible style={{ height: 44, justifyContent: 'center' }}>
        <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={styles.text}>
          {en.common_position.replace('{position}', `${nav.position}`).replace('{total}', `${nav.total}`)}
        </ThemedText>
      </View>
      <Step direction="next" to={nav.next} />
    </Animated.View>
  )
}
