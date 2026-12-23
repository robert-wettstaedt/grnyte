import { useHeaderHeight } from 'expo-router/react-navigation'
import { KeyboardAvoidingView, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../theme/useTheme'
import type { Body } from './bar'

export function FormBody({ busy, children, title }: Body) {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  const headerHeight = useHeaderHeight()
  return (
    // The app draws edge to edge, so the window does not shrink for the keyboard.
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={headerHeight}
      style={{ backgroundColor: colors.background, flex: 1 }}
    >
      <ScrollView
        contentContainerStyle={{
          paddingBottom: insets.bottom + 24,
          paddingLeft: insets.left + 16,
          paddingRight: insets.right + 16,
          paddingTop: 24,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* The web's form column: a tablet or a landscape phone keeps a readable width. */}
        <View
          // TalkBack opens a field without a touch.
          importantForAccessibility={busy ? 'no-hide-descendants' : 'auto'}
          pointerEvents={busy ? 'none' : 'auto'}
          style={{ alignSelf: 'center', gap: 20, maxWidth: 640, width: '100%' }}
        >
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 24 }}>
            {title}
          </Text>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
