import {
  Host,
  Icon,
  TextField as MaterialField,
  Text,
  useNativeState,
  type TextFieldRef,
} from '@expo/ui/jetpack-compose'
import { fillMaxWidth, padding, testID } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useState } from 'react'
import { View } from 'react-native'
import { nativeIcon } from '../../icons/nativeIcon'
import { useFieldLook } from './fieldLook.android'
import type { TextFieldProps } from './fieldNote'
import { useField } from './useField'

// `@expo/ui` text takes no size from the field around it, so each one names Material's.
/** Material's filled field, with the label and its note inside. */
export function TextField(props: TextFieldProps) {
  const { label, name, onChangeText, placeholder, value } = props
  const text = useNativeState(value)
  const { failed, note, onFocusChange, ref } = useField<TextFieldRef>(props)
  const { box, colors } = useFieldLook(failed)
  const [focused, setFocused] = useState(false)
  return (
    <View style={box}>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <MaterialField
          colors={colors}
          isError={failed}
          keyboardOptions={{ capitalization: 'sentences' }}
          modifiers={[fillMaxWidth(), testID(name)]}
          onFocusChanged={(now) => {
            setFocused(now)
            onFocusChange(now)
          }}
          onValueChange={onChangeText}
          ref={ref}
          singleLine
          textStyle={{ fontSize: 16 }}
          value={text}
        >
          <MaterialField.Label>
            <Text style={{ typography: focused || value !== '' ? 'bodySmall' : 'bodyLarge' }}>{label}</Text>
          </MaterialField.Label>
          {placeholder != null && (
            <MaterialField.Placeholder>
              <Text style={{ typography: 'bodyLarge' }}>{placeholder}</Text>
            </MaterialField.Placeholder>
          )}
          {failed && (
            <MaterialField.TrailingIcon>
              <Icon source={nativeIcon('circle-alert') as number} />
            </MaterialField.TrailingIcon>
          )}
          {note != null && (
            <MaterialField.SupportingText>
              {/* Material leaves no space below it, where the field's fill ends. */}
              <Text modifiers={[padding(0, 0, 0, 8)]} style={{ typography: 'bodySmall' }}>
                {note}
              </Text>
            </MaterialField.SupportingText>
          )}
        </MaterialField>
      </Host>
    </View>
  )
}
