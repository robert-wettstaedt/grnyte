import { FieldGroup, Host } from '@expo/ui'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { ThemedText } from '../../theme/ThemedText'
import { GROUP_HEADING, useGroupColors } from '../../ui/group'
import type { ValueGroupProps } from './ValueGroup'

/** As `ValueGroup.tsx`. Android's `FormBody` brings no `Host`. */
export function ValueGroup({ children, picture, title }: ValueGroupProps) {
  const { heading } = useGroupColors()
  return (
    <View style={{ gap: 8 }}>
      <ThemedText accessibilityRole="header" style={[GROUP_HEADING, { color: heading, paddingHorizontal: 16 }]}>
        {title}
      </ThemedText>
      {picture}
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <FieldGroup.Section>{children}</FieldGroup.Section>
      </Host>
    </View>
  )
}
