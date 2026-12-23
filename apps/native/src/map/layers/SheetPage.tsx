import en from '@grnyte/shared/messages/en'
import type { ReactNode } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'

interface Props {
  children: ReactNode
  onClose: () => void
  title: string
}

/** What a form sheet of the map holds: its title, a way out, and content that scrolls. */
export function SheetPage({ children, onClose, title }: Props) {
  const insets = useSafeAreaInsets()
  const { background } = useTheme()
  return (
    <ScrollView
      contentContainerStyle={{
        gap: 8,
        paddingBottom: insets.bottom + 16,
        paddingLeft: insets.left + 16,
        paddingRight: insets.right + 16,
      }}
      // Android's sheet takes every drag otherwise.
      nestedScrollEnabled
      // In landscape the sheet fills the screen with no grabber, so Close is the only way out.
      stickyHeaderIndices={[0]}
      style={{ backgroundColor: background }}
    >
      {/* Two views: a sticky header lends its style to a wrapper, a row layout too. */}
      <View style={{ backgroundColor: background, paddingTop: 24 }}>
        <View style={{ alignItems: 'center', flexDirection: 'row', gap: 16, justifyContent: 'space-between' }}>
          {/* Both capped, or a title breaks inside a word beside the button. */}
          <ThemedText
            accessibilityRole="header"
            maxFontSizeMultiplier={2}
            style={{ flexShrink: 1, fontSize: 20, fontWeight: '600' }}
          >
            {title}
          </ThemedText>
          <Pressable
            accessibilityRole="button"
            onPress={onClose}
            style={{ alignItems: 'flex-end', justifyContent: 'center', minHeight: 48, minWidth: 48 }}
            testID="closeSheet"
          >
            <ThemedText maxFontSizeMultiplier={2} style={{ fontSize: 17 }}>
              {en.common_close}
            </ThemedText>
          </Pressable>
        </View>
      </View>
      {children}
    </ScrollView>
  )
}
