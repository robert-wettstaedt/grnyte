import { Form, Host, RNHostView, Section, Text, VStack } from '@expo/ui/swift-ui'
import {
  animation,
  Animation,
  disabled,
  font,
  foregroundStyle,
  headerProminence,
  listRowBackground,
  listRowInsets,
  scrollDismissesKeyboard,
  scrollEdgeEffectStyle,
} from '@expo/ui/swift-ui/modifiers'
import { KeyboardAvoidingView, PlatformColor, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useReducedMotion } from '../loading/reducedMotion'
import { useTheme } from '../theme/useTheme'
import { GROUP } from '../ui/group'
import type { Body } from './actions/bar'
import { scrollToRow } from './fields/check/scrollToRow'
import { useMargin } from './fields/group/useMargin'

// On a tablet a form as wide as the window is hard to read: Android's stops at the same width.
const WIDE = { alignSelf: 'center', maxWidth: 672, width: '100%' } as const

const SPRING = Animation.spring({ dampingFraction: 1, response: 0.4 })

/** The system's grouped form. It scrolls, and keeps the focused field clear of the keyboard, by itself. */
export function FormBody({ about, above, busy, children, footer, moves = 0, pinned, subtitle, target, title }: Body) {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  const margin = useMargin()
  const still = useReducedMotion()
  return (
    <KeyboardAvoidingView
      behavior="padding"
      enabled={pinned != null}
      // The page starts under its clear bar. What is pinned keeps the home bar's space, which the keyboard covers.
      keyboardVerticalOffset={8 - Math.max(insets.bottom, 12)}
      // The form's own background, which no role of the theme names in both appearances.
      style={{ backgroundColor: PlatformColor('systemGroupedBackground'), flex: 1 }}
    >
      <Host seedColor={colors.tint} style={{ ...WIDE, flex: 1 }}>
        <Form
          modifiers={[
            disabled(busy),
            scrollDismissesKeyboard('interactively'),
            // Always there, as a modifier that comes and goes makes a new form.
            scrollToRow(target, !still),
            // From iOS 26 the fields fade under the bar's buttons. The system's own choice shows no effect here.
            scrollEdgeEffectStyle('soft', 'top'),
            // A line that appears takes the fields below it along, and what comes with it.
            ...(still ? [] : [animation(SPRING, subtitle?.length ?? 0), animation(SPRING, moves)]),
          ]}
        >
          {(title ?? subtitle) != null && (
            <Section
              header={
                <VStack alignment="leading" spacing={6}>
                  {title != null && (
                    <Text modifiers={[font({ textStyle: 'title', weight: 'bold' }), foregroundStyle(colors.text)]}>
                      {title}
                    </Text>
                  )}
                  {subtitle != null && (
                    <Text modifiers={[font({ textStyle: 'subheadline' }), foregroundStyle(colors.muted)]}>
                      {subtitle}
                    </Text>
                  )}
                </VStack>
              }
              // Before iOS 26 a standard header is set in capitals.
              modifiers={[headerProminence('increased')]}
            >
              {null}
            </Section>
          )}
          {above != null && (
            <Section
              modifiers={[
                listRowBackground('clear'),
                // The form has the margin already.
                listRowInsets({ bottom: 0, leading: -GROUP.margin, top: 0, trailing: -GROUP.margin }),
              ]}
            >
              <RNHostView matchContents={{ vertical: true }}>{above}</RNHostView>
            </Section>
          )}
          {about != null && (
            <Section>
              <RNHostView matchContents={{ vertical: true }}>
                <View style={{ flexDirection: 'row' }}>
                  {/* Starts narrow and grows: SwiftUI never makes the row narrower than its content starts, so long text would run out of it. */}
                  <View style={{ flexGrow: 1, width: 200 }}>{about}</View>
                </View>
              </RNHostView>
            </Section>
          )}
          {children}
          {footer != null && (
            <Section
              modifiers={[listRowBackground('clear'), listRowInsets({ bottom: 0, leading: 0, top: 0, trailing: 0 })]}
            >
              <RNHostView matchContents={{ vertical: true }}>{footer}</RNHostView>
            </Section>
          )}
        </Form>
      </Host>
      {pinned != null && (
        <View
          pointerEvents={busy ? 'none' : 'auto'}
          style={{
            ...WIDE,
            paddingBottom: Math.max(insets.bottom, 12),
            paddingLeft: insets.left + margin,
            paddingRight: insets.right + margin,
            paddingTop: 8,
          }}
        >
          {pinned}
        </View>
      )}
    </KeyboardAvoidingView>
  )
}
