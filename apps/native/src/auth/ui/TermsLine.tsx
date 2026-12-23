import { Text } from 'react-native'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'

export type LegalPage = 'privacy' | 'terms'

const TITLES: Record<LegalPage, () => string> = { privacy: m.legal_privacy_title, terms: m.legal_terms_title }

/** The terms notice: `text` with `{terms}` and `{privacy}` as links to the web pages. */
export function TermsLine({ onOpen, text }: { onOpen: (page: LegalPage) => void; text: string }) {
  const colors = useTheme()
  return (
    <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>
      {text.split(/\{(terms|privacy)\}/).map((part, index) =>
        // Odd parts are the captured names.
        index % 2 === 1 ? (
          <Text
            accessibilityRole="link"
            key={part}
            onPress={() => onOpen(part as LegalPage)}
            style={{ textDecorationLine: 'underline' }}
            testID={part}
          >
            {TITLES[part as LegalPage]()}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  )
}
