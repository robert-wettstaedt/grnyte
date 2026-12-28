import { Button, Host, Icon, Spacer, Text } from '@expo/ui/jetpack-compose'
import { height, testID, width } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { nativeIcon } from '../icons/nativeIcon'
import { styles, useComposeText } from './look/styles'
import type { Action } from './PrimaryAction'

/** The screen's one primary action, beside the toolbar. A long label is cut off where the row ends. */
export function PrimaryAction({ label, onPress }: Action) {
  const text = useComposeText()
  return (
    <View style={[styles.floating, { flexDirection: 'row', flexShrink: 1, marginLeft: 'auto' }]}>
      <Host fitContents={{ horizontal: true }} matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint}>
        <Button
          contentPadding={{ end: 16, start: 12 }}
          modifiers={[height(48), testID('siblingAction')]}
          onClick={onPress}
        >
          <Icon size={18} source={nativeIcon('plus') as number} />
          <Spacer modifiers={[width(8)]} />
          <Text maxLines={1} overflow="ellipsis" style={text}>
            {label}
          </Text>
        </Button>
      </Host>
    </View>
  )
}
