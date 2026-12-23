import { Form, Host, Section, Text } from '@expo/ui/swift-ui'
import { disabled, font, foregroundStyle, headerProminence, scrollDismissesKeyboard } from '@expo/ui/swift-ui/modifiers'
import { View } from 'react-native'
import { useTheme } from '../theme/useTheme'
import type { Body } from './bar'

/** The system's grouped form. It scrolls, and keeps the focused field clear of the keyboard, by itself. */
export function FormBody({ busy, children, title }: Body) {
  const colors = useTheme()
  return (
    <View style={{ backgroundColor: colors.surface, flex: 1 }}>
      <Host seedColor={colors.tint} style={{ flex: 1 }}>
        <Form modifiers={[disabled(busy), scrollDismissesKeyboard('interactively')]}>
          <Section
            header={
              <Text modifiers={[font({ textStyle: 'title', weight: 'bold' }), foregroundStyle(colors.text)]}>
                {title}
              </Text>
            }
            // Before iOS 26 a standard header is set in capitals.
            modifiers={[headerProminence('increased')]}
          >
            {null}
          </Section>
          {children}
        </Form>
      </Host>
    </View>
  )
}
