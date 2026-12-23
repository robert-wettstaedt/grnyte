import { Box, HorizontalFloatingToolbar, Host, Text } from '@expo/ui/jetpack-compose'
import { fillMaxHeight, height, padding } from '@expo/ui/jetpack-compose/modifiers'
import en from '@grnyte/shared/messages/en'
import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Animated } from 'react-native'
import { useSpring } from '../ui/motion/useSpring'
import { Step } from './Step'
import { styles, useComposeText } from './styles'

/** Stays mounted without siblings, so they fade in only when they arrive late. */
export function Steps({ nav }: { nav?: null | SheetNav }) {
  const opacity = useSpring(Number(nav != null))
  const text = useComposeText()
  if (nav == null) return null

  return (
    <Animated.View style={[styles.floating, { opacity }]}>
      <Host matchContents seedColor={BRAND_COLORS.light.tint}>
        <HorizontalFloatingToolbar modifiers={[height(48)]}>
          <Step direction="previous" to={nav.prev} />
          <Box contentAlignment="center" modifiers={[fillMaxHeight(), padding(4, 0, 4, 0)]}>
            <Text maxLines={1} style={text}>
              {en.common_position.replace('{position}', `${nav.position}`).replace('{total}', `${nav.total}`)}
            </Text>
          </Box>
          <Step direction="next" to={nav.next} />
        </HorizontalFloatingToolbar>
      </Host>
    </Animated.View>
  )
}
