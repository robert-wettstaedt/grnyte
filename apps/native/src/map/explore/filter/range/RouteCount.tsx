import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'
import { useReducedMotion } from '../../../../loading/reducedMotion'
import { m } from '../../../../paraglide/messages'
import { ThemedText } from '../../../../theme/ThemedText'
import { approach } from './approach'

interface Props {
  /** Absent while it is not known. */
  count?: number
}

/** The routes a filter leaves. The number runs to a new one from where it is; a screen reader only hears the end. */
export function RouteCount({ count }: Props) {
  const still = useReducedMotion()
  const [shown, setShown] = useState(count)
  const at = useRef(count)

  useEffect(() => {
    let last = performance.now()
    const step = (now: number) => {
      const next =
        count == null || at.current == null || still ? count : approach(at.current, count, Math.max(0, now - last))
      last = now
      at.current = next
      setShown(next == null ? next : Math.round(next))
      if (next !== count) frame = requestAnimationFrame(step)
    }
    let frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame)
  }, [count, still])

  return (
    <View
      accessibilityLabel={count == null ? undefined : m.routes_routesCount({ count })}
      accessibilityLiveRegion="polite"
      accessible
      testID="routesLeft"
    >
      <ThemedText maxFontSizeMultiplier={2} numberOfLines={1} style={{ fontSize: 15, fontVariant: ['tabular-nums'] }}>
        {count == null ? ' ' : m.routes_routesCount({ count: shown ?? count })}
      </ThemedText>
    </View>
  )
}
