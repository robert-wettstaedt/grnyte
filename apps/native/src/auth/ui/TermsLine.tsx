import { useRef } from 'react'
import { Linking, Text } from 'react-native'
import { ORIGIN } from '../../markdown/text/spans/links'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { dragged } from './dragged'

const TITLES = { privacy: m.legal_privacy_title, terms: m.legal_terms_title }

/** The terms notice: `text` with `{terms}` and `{privacy}` as links to the web pages. */
export function TermsLine({ text }: { text: string }) {
  const colors = useTheme()
  const pressedAt = useRef({})
  return (
    <Text style={{ color: colors.muted, fontSize: 13, lineHeight: 19, textAlign: 'center' }}>
      {text.split(/\{(terms|privacy)\}/).map((part, index) =>
        // Odd parts are the captured names.
        index % 2 === 1 ? (
          <Text
            accessibilityRole="link"
            key={part}
            onPress={({ nativeEvent }) => {
              // A SwiftUI form does not cancel the press when it scrolls, so a drag would open the page.
              if (!dragged(pressedAt.current, nativeEvent)) void Linking.openURL(`${ORIGIN}/legal/${part}`)
            }}
            onPressIn={({ nativeEvent }) =>
              void (pressedAt.current = { pageX: nativeEvent.pageX, pageY: nativeEvent.pageY })
            }
            style={{ color: colors.tint }}
            testID={part}
          >
            {TITLES[part as keyof typeof TITLES]()}
          </Text>
        ) : (
          part
        ),
      )}
    </Text>
  )
}
