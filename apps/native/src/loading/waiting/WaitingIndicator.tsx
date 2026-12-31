import { useEffect, useState } from 'react'
import { ActivityIndicator, Animated, StyleSheet, Text } from 'react-native'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { useReducedMotion } from '../reducedMotion'

/** One system progress indicator in a bar, fading in after its owner's delay; a slow note replaces it. */
export function WaitingIndicator({ slow, visible }: { slow: boolean; visible: boolean }) {
  const { muted } = useTheme()
  const still = useReducedMotion()
  const [fade] = useState(() => new Animated.Value(0))
  useEffect(() => {
    if (!visible || still) {
      fade.setValue(visible ? 1 : 0)
      return
    }
    const run = Animated.timing(fade, { duration: 180, toValue: 1, useNativeDriver: true })
    run.start()
    return () => run.stop()
  }, [fade, still, visible])
  if (!visible) return null
  if (slow) {
    return <Text style={[styles.note, { color: muted }]}>{m.common_takingLonger()}</Text>
  }
  return (
    <Animated.View style={{ opacity: fade }}>
      <ActivityIndicator accessibilityLabel={m.common_syncing()} color={muted} size="small" testID="waitingIndicator" />
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  note: { fontSize: 13, maxWidth: 220, textAlign: 'right' },
})
