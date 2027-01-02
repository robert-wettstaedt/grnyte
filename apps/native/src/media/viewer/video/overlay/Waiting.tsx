import { useEffect, useState } from 'react'
import { ActivityIndicator, StyleSheet, View } from 'react-native'
import { m } from '../../../../paraglide/messages'
import { BarFade } from '../../bar/BarFade'

const WAIT_MS = 250

/** The system's spinner over a video that loads. It waits a moment, so a quick start shows none. */
export function Waiting() {
  const [late, setLate] = useState(false)
  useEffect(() => {
    const timer = setTimeout(() => setLate(true), WAIT_MS)
    return () => clearTimeout(timer)
  }, [])
  return (
    <BarFade shown={late} style={[StyleSheet.absoluteFill, styles.middle]}>
      <View accessibilityLabel={m.media_loading()} accessible pointerEvents="none">
        <ActivityIndicator color="#fff" size="large" />
      </View>
    </BarFade>
  )
}

const styles = StyleSheet.create({ middle: { alignItems: 'center', justifyContent: 'center' } })
