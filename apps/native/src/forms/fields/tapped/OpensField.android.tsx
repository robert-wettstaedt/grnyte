import {
  Box,
  ExposedDropdownMenuBox,
  Host,
  Icon,
  IconButton,
  TextField as MaterialField,
  Text,
  useNativeState,
  type TextFieldRef,
} from '@expo/ui/jetpack-compose'
import { align, fillMaxWidth, menuAnchor, padding, testID } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import type { FieldProps } from '../check/fieldProps'
import { useCheck } from '../check/useCheck'
import { useFieldLook } from '../text/fieldLook.android'
import { FieldNote } from '../text/FieldNote.android'

type OpensFieldProps = Omit<FieldProps<string | undefined>, 'onChange'> & {
  /** What opens: a menu, or a dialog while `open`. */
  children: ReactNode
  icon: 'calendar' | 'chevron-down'
  /** Puts a cross in place of the icon. */
  onClear?: () => void
  onOpenChange: (open: boolean) => void
  open: boolean
  /** The value as people read it. */
  shown: string
}

/** Material's filled field that opens something instead of taking text. */
export function OpensField(props: OpensFieldProps) {
  const { children, icon, label, name, onClear, onOpenChange, open, shown } = props
  const ref = useRef<TextFieldRef>(null)
  const { failed, note, onFocusChange } = useCheck(props, ref)
  const { box, colors } = useFieldLook(failed)
  const { fontScale } = useWindowDimensions()
  const text = useNativeState(shown)
  const [focused, setFocused] = useState(false)
  useEffect(() => text.set(shown), [shown, text])
  return (
    <View style={box}>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <Box modifiers={[fillMaxWidth()]}>
          <ExposedDropdownMenuBox expanded={open} modifiers={[fillMaxWidth()]} onExpandedChange={onOpenChange}>
            <MaterialField
              colors={colors}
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
              {/* The slot stays: one that comes later never shows. */}
              <MaterialField.TrailingIcon>
                {onClear == null && <Icon source={nativeIcon(icon) as number} />}
              </MaterialField.TrailingIcon>
              <FieldNote note={note} />
            </MaterialField>
            {children}
          </ExposedDropdownMenuBox>
          {/* Beside the field, not in it: there a tap on the cross would open the field too. */}
          {onClear != null && (
            <IconButton
              modifiers={[align('topEnd'), padding(0, Math.max(4, 20 * fontScale - 16), 4, 0), testID(`${name}-clear`)]}
              onClick={onClear}
            >
              <Icon contentDescription={m.common_clear()} source={nativeIcon('close') as number} />
            </IconButton>
          )}
        </Box>
      </Host>
    </View>
  )
}
