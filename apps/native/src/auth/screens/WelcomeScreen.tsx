import en from '@grnyte/shared/messages/en'
import { Image, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import icon from '../../../assets/icon.png'
import { useTheme } from '../../theme/useTheme'
import { APP_NAME, TERMS_AGREE } from '../message'
import { ActionButton } from '../ui/ActionButton'
import { TermsLine, type LegalPage } from '../ui/TermsLine'

/** The app's first screen, as the installed web app's: what it is, then the two ways in. */
export function WelcomeScreen({
  notice,
  onCreateAccount,
  onOpenLegal,
  onSignIn,
}: {
  /** Why the app is back here, said once: the session ended without the person signing out. */
  notice?: string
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
          <Text style={{ color: colors.muted, fontSize: 16, textAlign: 'center' }}>{en.landing_tagline}</Text>
        </View>
        {notice != null && (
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
            {notice}
          </Text>
        )}
        <ActionButton label={en.auth_createAccount} onPress={onCreateAccount} testID="createAccount" />
        <ActionButton label={en.auth_welcomeSignIn} onPress={onSignIn} outlined testID="signIn" />
        <TermsLine onOpen={onOpenLegal} text={TERMS_AGREE} />
      </View>
    </View>
  )
}
