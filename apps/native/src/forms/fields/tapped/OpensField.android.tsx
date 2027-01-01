import {
  Box,
  ExposedDropdownMenuBox,
  Host,
  Icon,
  TextField as MaterialField,
  Text,
  useNativeState,
  type TextFieldRef,
} from '@expo/ui/jetpack-compose'
import { fillMaxWidth, menuAnchor, testID } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { View } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import type { FieldProps, Held } from '../check/fieldProps'
import { useRow } from '../check/rows.android'
import { useCheck } from '../check/useCheck'
import { useFieldLook } from '../text/fieldLook.android'
import { FieldNote } from '../text/FieldNote.android'

type OpensFieldProps = Omit<FieldProps<string | undefined>, 'onChange'> & {
  /** What opens: a menu, or a dialog while `open`. */
  children: ReactNode
  icon: 'calendar' | 'chevron-down'
  onOpenChange: (open: boolean) => void
  open: boolean
  /** The value as people read it. */
  shown: string
} & Held<string | undefined>

/** Material's filled field that opens something instead of taking text. */
export function OpensField(props: OpensFieldProps) {
  const { children, icon, label, name, onOpenChange, open, shown, waiting } = props
  const ref = useRef<TextFieldRef>(null)
  const row = useRow(name)
  const { failed, note, onFocusChange } = useCheck(props, ref)
  const { box, colors } = useFieldLook(failed)
  const text = useNativeState(shown)
  const [focused, setFocused] = useState(false)
  useEffect(() => text.set(shown), [shown, text])
  return (
    <View ref={row} style={box}>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <Box modifiers={[fillMaxWidth()]}>
          <ExposedDropdownMenuBox expanded={open} modifiers={[fillMaxWidth()]} onExpandedChange={onOpenChange}>
            <MaterialField
              colors={colors}
              enabled={!waiting}
              isError={failed}
              modifiers={[fillMaxWidth(), menuAnchor(), testID(name)]}
              onFocusChanged={(now) => {
                setFocused(now)
                onFocusChange(now)
              }}
              readOnly
              ref={ref}
              singleLine
              textStyle={{ fontSize: 16 }}
              value={text}
            >
              <MaterialField.Label>
                <Text style={{ typography: focused || shown !== '' ? 'bodySmall' : 'bodyLarge' }}>{label}</Text>
              </MaterialField.Label>
              <MaterialField.TrailingIcon>
                {!waiting && <Icon source={nativeIcon(icon) as number} />}
              </MaterialField.TrailingIcon>
              <FieldNote note={note} />
            </MaterialField>
            {children}
          </ExposedDropdownMenuBox>
        </Box>
      </Host>
    </View>
  )
}
