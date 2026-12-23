import { useState, type ReactNode } from 'react'
import { StyleSheet } from 'react-native'
import { SafeAreaInsetsContext, SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context'
import { FloatingPill } from './FloatingPill'
import { createPill } from './pill'
import { PillContext } from './usePillOffer'

/** A screen with its own pill floating at its top. Whatever is inside offers to it with `usePillOffer`. */
export function PillHost({ children, focused = true }: { children: ReactNode; focused?: boolean }) {
  const [pill] = useState(createPill)
  const insets = useSafeAreaInsets()
  return (
    <PillContext value={pill}>
      {/* The pill's insets start at this screen's top: below a header there is none. Around the screen and not
          over it, because on Android a provider takes every touch, whatever its `pointerEvents`. */}
      <SafeAreaProvider style={styles.screen}>
        {/* First, so that the system still finds the screen's scroll view for its bars. */}
        <SafeAreaInsetsContext value={insets}>{children}</SafeAreaInsetsContext>
        <FloatingPill focused={focused} pill={pill} />
      </SafeAreaProvider>
    </PillContext>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
})
