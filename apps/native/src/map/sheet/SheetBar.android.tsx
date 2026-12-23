import { Host } from '@expo/ui'
import { Row, Text, TextButton } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Stack } from 'expo-router'
import { View } from 'react-native'
import { RoundButton } from '../../button/RoundButton'
import { m } from '../../paraglide/messages'
import type { SheetBarProps } from './SheetBar'

/** As `SheetBar.tsx`. The router's own toolbar draws icons only on Android, and these actions are words. */
export function SheetBar({ actions = [], onClose, title }: SheetBarProps) {
  return (
    <Stack.Screen
      options={{
        headerLeft: () => (
          // The title bar leaves no room between its button and the title.
          <View style={{ marginRight: 12 }}>
            <RoundButton flat icon="close" label={m.common_close()} onPress={onClose} testID="closeSheet" />
          </View>
        ),
        headerRight: () => (
          <Host matchContents seedColor={BRAND_COLORS.light.tint}>
            <Row>
              {actions.map(({ disabled, label, onPress }) => (
                <TextButton enabled={!disabled} key={label} onClick={onPress}>
                  <Text>{label}</Text>
                </TextButton>
              ))}
            </Row>
          </Host>
        ),
        title,
      }}
    />
  )
}
