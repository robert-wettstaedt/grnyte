import type { ReactNode } from 'react'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'

/** How many there are, at the end of a `SectionHeading`. */
export function SectionCount({ children }: { children: ReactNode }) {
  const { muted } = useTheme()
  return (
    <ThemedText
      maxFontSizeMultiplier={MAX_TEXT_SCALE}
      style={{ color: muted, fontSize: 15, fontVariant: ['tabular-nums'], lineHeight: 20 }}
    >
      {children}
    </ThemedText>
  )
}
