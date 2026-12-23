import { Column, Host } from '@expo/ui'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import type { ReactNode } from 'react'
import { ScrollView } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

/** As `SheetForm.tsx`. `FieldGroup` scrolls by itself, but the sheet does not notice and takes every drag. */
export function SheetForm({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    // Around the scrolling, or it takes a slanting drag away from a handle inside.
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          padding: 16,
          paddingBottom: insets.bottom + 16,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
        }}
        keyboardShouldPersistTaps="handled"
        nestedScrollEnabled
      >
        <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
          <Column spacing={24}>{children}</Column>
        </Host>
      </ScrollView>
    </GestureHandlerRootView>
  )
}
