import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'

/** Above every screen and sheet of the app's window; only a React Native `Modal` has a window of its own. */
export function ToastOverlay({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { elevation: 24, zIndex: 1 }]}>
      {children}
    </View>
  )
}
