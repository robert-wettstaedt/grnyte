import { Host, Icon } from '@expo/ui'
import { FilledIconButton, useMaterialColors } from '@expo/ui/jetpack-compose'
import { size } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { nativeIcon } from '../icons/nativeIcon'
import { FLOATING_SHADOW } from '../theme/shadow'
import type { RoundButtonProps } from './RoundButton'

export const ROUND_BUTTON = 48

/** As `RoundButton.tsx`: Material's icon button in the colours of a surface, as large as its touch area. Its floating button is for a screen's main action. */
export function RoundButton({ flat = false, icon, label, onPress, testID }: RoundButtonProps) {
  const { onSurface, surfaceContainerHigh } = useMaterialColors({ seedColor: BRAND_COLORS.light.tint })
  return (
    // The shadow on a view around it: Compose draws none outside its host.
    <View style={{ borderRadius: ROUND_BUTTON / 2, boxShadow: flat ? undefined : FLOATING_SHADOW }}>
      <Host matchContents seedColor={BRAND_COLORS.light.tint} testID={testID}>
        <FilledIconButton
          colors={{ containerColor: surfaceContainerHigh, contentColor: onSurface }}
          modifiers={[size(ROUND_BUTTON, ROUND_BUTTON)]}
          onClick={onPress}
        >
          <Icon accessibilityLabel={label} color={onSurface} name={nativeIcon(icon)} size={24} />
        </FilledIconButton>
      </Host>
    </View>
  )
}
