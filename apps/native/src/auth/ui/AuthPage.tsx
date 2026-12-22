import type { ReactNode } from 'react'
import { Image, KeyboardAvoidingView, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import icon from '../../../assets/icon.png'
import { useTheme } from '../../theme/useTheme'
import type { Refusal } from '../api'
import { APP_NAME, message } from '../message'

/** A full page of the signed-out flow: heading, a refusal that belongs to no field, then the form. */
export function AuthPage({
  children,
  refusal,
  subtitle,
  title,
}: {
  children: ReactNode
  /** Shown above the form unless it names a field, which shows it itself. */
  refusal?: Refusal
  subtitle: string
  title: string
}) {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  return (
    // Android too: the app draws edge to edge, so the window does not shrink for the keyboard.
    <KeyboardAvoidingView behavior="padding" style={{ backgroundColor: colors.background, flex: 1 }}>
      <ScrollView
        contentContainerStyle={{
          flexGrow: 1,
          justifyContent: 'center',
          paddingBottom: insets.bottom + 24,
          paddingLeft: insets.left + 24,
          paddingRight: insets.right + 24,
          paddingTop: insets.top + 24,
        }}
        keyboardShouldPersistTaps="handled"
      >
        {/* A phone's width at most, so a tablet or a landscape phone keeps a readable form. */}
        <View style={{ alignSelf: 'center', gap: 16, maxWidth: 440, width: '100%' }}>
          {/* The app's mark above every page, as on the web's phone layout. */}
          <View style={{ alignItems: 'center', alignSelf: 'center', flexDirection: 'row', gap: 10, marginBottom: 14 }}>
            <Image accessibilityIgnoresInvertColors source={icon} style={{ borderRadius: 9, height: 32, width: 32 }} />
            <Text style={{ color: colors.text, fontSize: 21, fontWeight: '700' }}>{APP_NAME}</Text>
          </View>
          <View style={{ gap: 6 }}>
            <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 26, fontWeight: '700' }}>
              {title}
            </Text>
            <Text style={{ color: colors.muted, fontSize: 15, lineHeight: 21 }}>{subtitle}</Text>
          </View>
          {refusal != null && refusal.field == null && (
            <Text
              accessibilityLiveRegion="polite"
              accessibilityRole="alert"
              style={{ color: colors.error }}
              testID="error"
            >
              {message(refusal)}
            </Text>
          )}
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
