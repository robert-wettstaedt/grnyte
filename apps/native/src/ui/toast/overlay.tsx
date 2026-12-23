import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { FullWindowOverlay } from 'react-native-screens'

/** Where toasts are drawn: a layer over the whole window, sheets included. Android has its own file. */
export function ToastOverlay({ children }: { children: ReactNode }) {
  return (
    <FullWindowOverlay unstable_accessibilityContainerViewIsModal={false}>
      <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
        {children}
      </View>
    </FullWindowOverlay>
  )
}
