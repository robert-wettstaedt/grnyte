import { Column, Host, Row, Text, ToggleButton } from '@expo/ui/jetpack-compose'
import { fillMaxWidth, semantics, testID, weight } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useTheme } from '../../../theme/useTheme'
import type { KindButtonProps } from './kinds'

/** Material's toggle buttons, as wide as each other: below each other where `stacked`. */
export function KindButtons({ buttons, stacked }: { buttons: KindButtonProps[]; stacked: boolean }) {
  const { fill, onTint, text, tint } = useTheme()
  const each = buttons.map((button) => (
    <ToggleButton
      checked={button.on}
      colors={{ checkedContainerColor: tint, checkedContentColor: onTint, containerColor: fill, contentColor: text }}
      enabled={!button.disabled}
      key={button.testID}
      modifiers={[
        stacked ? fillMaxWidth() : weight(1),
        testID(button.testID),
        semantics({ contentDescription: button.said }),
      ]}
      onCheckedChange={button.onPress}
    >
      <Text maxLines={1} style={{ typography: 'labelLarge' }}>
        {button.label}
      </Text>
    </ToggleButton>
  ))
  return (
    <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ alignSelf: 'stretch' }}>
      {stacked ? (
        <Column modifiers={[fillMaxWidth()]} verticalArrangement={{ spacedBy: 8 }}>
          {each}
        </Column>
      ) : (
        <Row horizontalArrangement={{ spacedBy: 8 }} modifiers={[fillMaxWidth()]}>
          {each}
        </Row>
      )}
    </Host>
  )
}
