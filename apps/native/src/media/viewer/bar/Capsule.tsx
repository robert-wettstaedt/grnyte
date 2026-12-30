import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect'
import type { ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { BarFade, FADE_MS } from './BarFade'

type Props = {
  children: ReactNode
  /** Answers the touch, for a button. */
  interactive?: boolean
  /** A circle for one icon. */
  round?: boolean
  shown: boolean
}

/** The system's glass around text or an icon over a photo; a dark ground where the system has none. */
export function Capsule({ children, interactive = false, round = false, shown }: Props) {
  const shape = [styles.capsule, round ? styles.round : styles.wide]
  if (!isLiquidGlassAvailable())
    return (
      <BarFade shown={shown} style={[shape, styles.dark]}>
        {children}
      </BarFade>
    )
  return (
    <GlassView
      colorScheme="dark"
      glassEffectStyle={{ animate: true, animationDuration: FADE_MS / 1000, style: shown ? 'regular' : 'none' }}
      isInteractive={interactive}
      pointerEvents={shown ? 'auto' : 'none'}
      style={shape}
    >
      <BarFade shown={shown}>{children}</BarFade>
    </GlassView>
  )
}

const styles = StyleSheet.create({
  capsule: { borderRadius: 22, justifyContent: 'center', minHeight: 44 },
  dark: { backgroundColor: '#000000a6' },
  round: { width: 44 },
  wide: { paddingHorizontal: 20 },
})
