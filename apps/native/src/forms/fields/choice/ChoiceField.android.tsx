import { Host, Text as MaterialText, SegmentedButton, SingleChoiceSegmentedButtonRow } from '@expo/ui/jetpack-compose'
import { fillMaxWidth, testID } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Text, View } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import { useFieldLook } from '../text/fieldLook.android'
import type { ChoiceFieldProps } from './choice'

// shortcut: Material's older segmented button, until `@expo/ui` has the connected button group that replaces it.
/** The label, Material's segmented button and its hint. */
export function ChoiceField<Value extends string>({
  above,
  disabled,
  hint,
  label,
  name,
  onChange,
  options,
  value,
}: ChoiceFieldProps<Value>) {
  const { alone, box } = useFieldLook(false)
  const colors = useTheme()
  return (
    // Among other fields it stands on the same fill. Alone it needs none.
    <View style={[{ gap: 6 }, !alone && [box, { paddingVertical: 12 }]]}>
      {above ?? (
        // The group already says it.
        <Text importantForAccessibility="no" style={{ color: colors.muted, fontSize: 12, paddingHorizontal: 16 }}>
          {label}
        </Text>
      )}
      {/* Only the buttons: TalkBack reads no text inside a group that has a label. */}
      <View accessibilityLabel={label} accessibilityRole="radiogroup">
        <Host
          matchContents={{ vertical: true }}
          seedColor={BRAND_COLORS.light.tint}
          style={alone ? { width: '100%' } : { marginHorizontal: 16 }}
        >
          <SingleChoiceSegmentedButtonRow modifiers={[fillMaxWidth()]}>
            {options.map((option) => (
              <SegmentedButton
                enabled={!disabled}
                key={option.value}
                modifiers={[testID(`${name}-${option.value}`)]}
                onClick={() => onChange(option.value)}
                selected={option.value === value}
              >
                <SegmentedButton.Label>
                  <MaterialText maxLines={1} overflow="ellipsis">
                    {option.label}
                  </MaterialText>
                </SegmentedButton.Label>
              </SegmentedButton>
            ))}
          </SingleChoiceSegmentedButtonRow>
        </Host>
      </View>
      {hint != null && <Text style={{ color: colors.muted, fontSize: 12, paddingHorizontal: 16 }}>{hint}</Text>}
    </View>
  )
}
