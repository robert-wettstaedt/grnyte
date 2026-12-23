import { Host, Icon } from '@expo/ui'
import { IconButton, Row, Text, TextButton } from '@expo/ui/jetpack-compose'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Stack } from 'expo-router'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import type { SheetBarProps } from './SheetBar'

/** As `SheetBar.tsx`. The router's own toolbar draws icons only on Android, and these actions are words. */
export function SheetBar({ actions = [], onClose, title }: SheetBarProps) {
  return (
    <Stack.Screen
      options={{
        headerLeft: () => (
          <Host matchContents seedColor={BRAND_COLORS.light.tint}>
            <IconButton onClick={onClose}>
              <Icon accessibilityLabel={m.common_close()} name={nativeIcon('close')} size={24} />
            </IconButton>
          </Host>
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
