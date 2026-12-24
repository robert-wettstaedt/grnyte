import { Image, Platform, ScrollView, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import icon from '../../../assets/icon.png'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { APP_NAME, termsAgree } from '../message'
import { ActionButton } from '../ui/ActionButton'
import { TermsLine } from '../ui/TermsLine'

/** The app's first screen, as the installed web app's: what it is, then the two ways in. */
export function WelcomeScreen({
  endedByItself = false,
  onCreateAccount,
  onSignIn,
}: {
  /** The app is back here without the person signing out, which it says. */
  endedByItself?: boolean
  onCreateAccount: () => void
  onSignIn: () => void
}) {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  return (
    // It scrolls where its lines do not fit: the largest text, or a phone on its side.
    <ScrollView
      contentContainerStyle={{
        flexGrow: 1,
        paddingBottom: insets.bottom + 24,
        paddingLeft: insets.left + 24,
        paddingRight: insets.right + 24,
        paddingTop: insets.top + 24,
      }}
      style={{ backgroundColor: colors.background }}
    >
      <View style={{ alignSelf: 'center', flexGrow: 1, gap: 16, maxWidth: 440, width: '100%' }}>
        <View style={{ alignItems: 'center', flexGrow: 1, gap: 14, justifyContent: 'center' }}>
          <Image accessibilityIgnoresInvertColors source={icon} style={{ borderRadius: 20, height: 76, width: 76 }} />
          <Text
            accessibilityRole="header"
            // One word: at the largest text it shrinks to the width, as it cannot break.
            adjustsFontSizeToFit
            numberOfLines={1}
            style={{ color: colors.text, fontSize: 34, fontWeight: '700' }}
          >
            {APP_NAME}
          </Text>
          <Text style={{ color: colors.muted, fontSize: 16, textAlign: 'center' }}>{m.landing_tagline()}</Text>
        </View>
        {endedByItself && (
          <Text
            accessibilityLiveRegion="polite"
            accessibilityRole="alert"
            style={{
              borderColor: colors.border,
              borderRadius: 12,
              borderWidth: 1,
              color: colors.text,
              fontSize: 14,
              padding: 12,
              textAlign: 'center',
            }}
            testID="notice"
          >
            {m.auth_sessionEnded()}
          </Text>
        )}
        {/* Material's button keeps 4 dp of touch area above and below what it draws. */}
        <View style={{ gap: Platform.OS === 'android' ? 8 : 16 }}>
          <ActionButton label={m.auth_createAccount()} onPress={onCreateAccount} testID="createAccount" />
          <ActionButton label={m.auth_welcomeSignIn()} onPress={onSignIn} outlined testID="signIn" />
        </View>
        <TermsLine text={termsAgree()} />
      </View>
    </ScrollView>
  )
}
