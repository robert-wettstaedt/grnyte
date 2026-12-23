import { Image, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import icon from '../../../assets/icon.png'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { APP_NAME, termsAgree } from '../message'
import { ActionButton } from '../ui/ActionButton'
import { TermsLine, type LegalPage } from '../ui/TermsLine'

/** The app's first screen, as the installed web app's: what it is, then the two ways in. */
export function WelcomeScreen({
  endedByItself = false,
  onCreateAccount,
  onOpenLegal,
  onSignIn,
}: {
  /** The app is back here without the person signing out, which it says. */
  endedByItself?: boolean
  onCreateAccount: () => void
  onOpenLegal: (page: LegalPage) => void
  onSignIn: () => void
}) {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  return (
    <View
      style={{
        backgroundColor: colors.background,
        flex: 1,
        paddingBottom: insets.bottom + 24,
        paddingLeft: insets.left + 24,
        paddingRight: insets.right + 24,
        paddingTop: insets.top + 24,
      }}
    >
      <View style={{ alignSelf: 'center', flex: 1, gap: 16, maxWidth: 440, width: '100%' }}>
        <View style={{ alignItems: 'center', flex: 1, gap: 14, justifyContent: 'center' }}>
          <Image accessibilityIgnoresInvertColors source={icon} style={{ borderRadius: 20, height: 76, width: 76 }} />
          <Text accessibilityRole="header" style={{ color: colors.text, fontSize: 34, fontWeight: '700' }}>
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
        <ActionButton label={m.auth_createAccount()} onPress={onCreateAccount} testID="createAccount" />
        <ActionButton label={m.auth_welcomeSignIn()} onPress={onSignIn} outlined testID="signIn" />
        <TermsLine onOpen={onOpenLegal} text={termsAgree()} />
      </View>
    </View>
  )
}
