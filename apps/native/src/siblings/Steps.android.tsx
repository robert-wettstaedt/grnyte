import { Box, HorizontalFloatingToolbar, Host } from '@expo/ui/jetpack-compose'
import { fillMaxHeight, height, padding } from '@expo/ui/jetpack-compose/modifiers'
import type { SheetNav } from '@grnyte/shared/navigation/siblings'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Animated } from 'react-native'
import { RollingText } from '../forms/fields/grade/RollingText.android'
import { m } from '../paraglide/messages'
import type { Direction } from '../ui/motion/step/travel'
import { useBefore } from '../ui/motion/useBefore'
import { useSpring } from '../ui/motion/useSpring'
import { styles, useComposeText } from './look/styles'
import { Step } from './Step'

/** Stays mounted without siblings, so they fade in only when they arrive late. */
export function Steps({
  nav,
  onStep,
}: {
  dark?: boolean
  nav?: null | SheetNav
  onStep: (href: string, direction: Direction) => void
}) {
  const opacity = useSpring(Number(nav != null))
  const text = useComposeText()
  const before = useBefore(nav?.position)
  if (nav == null) return null

  return (
    <Animated.View style={[styles.floating, { opacity }]}>
      <Host matchContents seedColor={BRAND_COLORS.light.tint}>
        <HorizontalFloatingToolbar modifiers={[height(48)]}>
          <Step direction="previous" onStep={onStep} to={nav.prev} />
          <Box contentAlignment="center" modifiers={[fillMaxHeight(), padding(4, 0, 4, 0)]}>
            <RollingText
              down={before != null && before > nav.position}
              style={text}
              text={m.common_position({ position: nav.position, total: nav.total })}
            />
          </Box>
          <Step direction="next" onStep={onStep} to={nav.next} />
        </HorizontalFloatingToolbar>
      </Host>
    </Animated.View>
  )
}
