import { Host, Icon } from '@expo/ui'
import { FilledIconButton, FilledIconToggleButton, useMaterialColors } from '@expo/ui/jetpack-compose'
import { size } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { View } from 'react-native'
import { nativeIcon } from '../icons/nativeIcon'
import { FLOATING_SHADOW } from '../theme/shadow'
import type { RoundButtonProps } from './RoundButton'

export const ROUND_BUTTON = 48

/** As `RoundButton.tsx`: Material's icon button in the colours of a surface, as large as its touch area. Its floating button is for a screen's main action. */
export function RoundButton({ active: state, flat = false, icon, label, onPress, testID }: RoundButtonProps) {
  const switches = state != null
  const active = state === true
  const { onPrimary, onSurface, primary, surfaceContainerHigh } = useMaterialColors({
    seedColor: BRAND_COLORS.light.tint,
  })
  const colors = { containerColor: surfaceContainerHigh, contentColor: onSurface }
  const face = (
    <Icon accessibilityLabel={label} color={active ? onPrimary : onSurface} name={nativeIcon(icon, active)} size={24} />
  )
  const modifiers = [size(ROUND_BUTTON, ROUND_BUTTON)]
  return (
    // The shadow on a view around it: Compose draws none outside its host.
    <View style={{ borderRadius: ROUND_BUTTON / 2, boxShadow: flat ? undefined : FLOATING_SHADOW }}>
      <Host matchContents seedColor={BRAND_COLORS.light.tint} testID={testID}>
        {switches ? (
          // Material's filled toggle: the primary colours once selected, and TalkBack hears on and off.
          <FilledIconToggleButton
            checked={active}
            colors={{ ...colors, checkedContainerColor: primary, checkedContentColor: onPrimary }}
            modifiers={modifiers}
            onCheckedChange={onPress}
          >
            {face}
          </FilledIconToggleButton>
        ) : (
          <FilledIconButton colors={colors} modifiers={modifiers} onClick={onPress}>
            {face}
          </FilledIconButton>
        )}
      </Host>
    </View>
  )
}
