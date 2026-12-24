import { Host, Text as MaterialText, SegmentedButton, SingleChoiceSegmentedButtonRow } from '@expo/ui/jetpack-compose'
import { fillMaxWidth, testID } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Text, View } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import type { ChoiceFieldProps } from './choice'

// shortcut: Material's older segmented button, until `@expo/ui` has the connected button group that replaces it.
/** The label, Material's segmented button and its hint. */
export function ChoiceField<Value extends string>({
  hint,
  label,
  name,
  onChange,
  options,
  value,
}: ChoiceFieldProps<Value>) {
  const colors = useTheme()
  return (
    <View accessibilityLabel={label} accessibilityRole="radiogroup" style={{ gap: 6 }}>
      {/* The group already says it. */}
      <Text importantForAccessibility="no" style={{ color: colors.muted, fontSize: 12, paddingHorizontal: 16 }}>
        {label}
      </Text>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
          {options.map((option) => (
            <SegmentedButton
              key={option.value}
              modifiers={[testID(`${name}-${option.value}`)]}
              onClick={() => onChange(option.value)}
              selected={option.value === value}
            >
              <SegmentedButton.Label>
                <MaterialText>{option.label}</MaterialText>
              </SegmentedButton.Label>
            </SegmentedButton>
          ))}
        </SingleChoiceSegmentedButtonRow>
      </Host>
      {hint != null && <Text style={{ color: colors.muted, fontSize: 12, paddingHorizontal: 16 }}>{hint}</Text>}
    </View>
  )
}
