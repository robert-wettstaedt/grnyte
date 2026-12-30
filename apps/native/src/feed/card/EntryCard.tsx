import type { ReactNode } from 'react'
import { Platform, StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReducedMotion } from '../../loading/reducedMotion'
import { GROUP, OUTER, useCardColors } from '../../ui/group'
import { FADE, useLayoutMotion } from '../../ui/motion/useLayoutMotion'

interface Props {
  children: ReactNode
  /** Without the card's ground, for what is only a line on the page. */
  quiet?: boolean
}

/** The card around one entry of the feed. It cuts off what is still on its way in or out. */
export function EntryCard({ children, quiet = false }: Props) {
  const { card } = useCardColors()
  const { spring } = useLayoutMotion()
  const still = useReducedMotion()
  return (
    <Animated.View
      layout={spring}
      style={[
        styles.card,
        quiet && styles.quiet,
        // Its own color without any of it: "transparent" would blend through black.
        { backgroundColor: quiet ? `${card.slice(0, 7)}00` : card },
        { transitionDuration: still ? 0 : FADE, transitionProperty: 'backgroundColor' },
      ]}
    >
      {children}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  // Twice this between two cards: at most 8 in Material.
  card: {
    borderRadius: OUTER,
    marginHorizontal: GROUP.margin,
    marginVertical: Platform.OS === 'ios' ? 6 : 4,
    overflow: 'hidden',
  },
  quiet: { marginVertical: 0 },
})
