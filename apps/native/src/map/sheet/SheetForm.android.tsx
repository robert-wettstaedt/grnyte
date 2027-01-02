import { Column, Host } from '@expo/ui'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useState, type ReactElement, type ReactNode } from 'react'
import { ScrollView } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

interface Props {
  below?: false | ReactElement
  bottom?: number
  children: ReactNode
  empty?: false | ReactElement
}

/** As `SheetForm.tsx`. `FieldGroup` scrolls by itself, but the sheet does not notice and takes every drag. */
export function SheetForm({ below, bottom, children, empty }: Props) {
  const insets = useSafeAreaInsets()
  const [viewport, setViewport] = useState(0)
  return (
    <ScrollView
      contentContainerStyle={{
        // The sheet gets a drag only while the list can scroll at all.
        minHeight: empty ? viewport + 1 : undefined,
        padding: 16,
        paddingBottom: (bottom ?? insets.bottom) + 16,
        paddingLeft: insets.left + 16,
        paddingRight: insets.right + 16,
      }}
      keyboardShouldPersistTaps="handled"
      nestedScrollEnabled
      onLayout={({ nativeEvent }) => setViewport(nativeEvent.layout.height)}
    >
      {/* In the same list: the sheet follows only the first one it finds. */}
      {empty || (
        <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
          <Column spacing={24}>{children}</Column>
        </Host>
      )}
      {!empty && below}
    </ScrollView>
  )
}
