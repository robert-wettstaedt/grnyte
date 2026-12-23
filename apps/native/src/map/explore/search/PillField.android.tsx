import { Icon } from '@expo/ui'
import {
  BasicTextField,
  Box,
  IconButton,
  Row,
  Text,
  useMaterialColors,
  type TextFieldRef,
} from '@expo/ui/jetpack-compose'
import {
  background,
  clip,
  defaultMinSize,
  fillMaxWidth,
  padding,
  semantics,
  Shapes,
  weight,
} from '@expo/ui/jetpack-compose/modifiers'
import { useEffect, useImperativeHandle, useRef, useState, type ReactNode, type Ref } from 'react'
import { Keyboard } from 'react-native'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import type { SearchRowRef } from './SearchRow'

/** Height, text and margin are Google Maps': Material's own field is taller, with smaller text. */
const SIZE = 20

interface Props {
  label: string
  onFocus?: (focused: boolean) => void
  onSearch: (text: string) => void
  placeholder: string
  ref?: Ref<SearchRowRef>
  /** What is searched when the field appears: after that it keeps its own text. */
  start?: string
  /** A button at the end. */
  trailing?: ReactNode
}

/** A field that looks like Material's search bar, which itself has no place for a button. Goes inside a `Host`. */
export function PillField({ label, onFocus, onSearch, placeholder, ref, start = '', trailing }: Props) {
  const { onSurface, onSurfaceVariant, primary, surfaceContainerHigh } = useMaterialColors()
  const field = useRef<TextFieldRef>(null)
  const first = useRef(start)
  const [filled, setFilled] = useState(start !== '')
  const blur = () => void field.current?.blur()
  const change = (text: string) => {
    setFilled(text !== '')
    onSearch(text)
  }
  useImperativeHandle(ref, () => ({ blur }), [])
  useEffect(() => {
    if (first.current !== '') void field.current?.setText(first.current)
    // Back only closes the keyboard, and would leave a field that nobody types in with the focus.
    const hidden = Keyboard.addListener('keyboardDidHide', blur)
    return () => hidden.remove()
  }, [])

  return (
    <BasicTextField
      cursorColor={primary}
      keyboardOptions={{ autoCorrectEnabled: false, imeAction: 'search' }}
      modifiers={[fillMaxWidth(), semantics({ contentDescription: label })]}
      onFocusChanged={onFocus}
      onValueChange={change}
      ref={field}
      singleLine
      textStyle={{ color: onSurface, fontSize: SIZE }}
    >
      <BasicTextField.DecorationBox>
        <Row
          modifiers={[
            fillMaxWidth(),
            defaultMinSize({ minHeight: 48 }),
            clip(Shapes.Circle),
            background(surfaceContainerHigh),
            padding(16, 0, 0, 0),
          ]}
          verticalAlignment="center"
        >
          <Icon color={onSurfaceVariant} name={nativeIcon('search')} size={24} />
          <Box contentAlignment="centerStart" modifiers={[weight(1), padding(12, 0, 0, 0)]}>
            <BasicTextField.InnerTextField />
            <BasicTextField.Placeholder>
              <Text color={onSurfaceVariant} maxLines={1} style={{ fontSize: SIZE }}>
                {placeholder}
              </Text>
            </BasicTextField.Placeholder>
          </Box>
          {filled && (
            <IconButton
              onClick={() => {
                // Only typing reports a change.
                void field.current?.clear()
                change('')
              }}
            >
              <Icon accessibilityLabel={m.map_clearSearch()} name={nativeIcon('close')} size={24} />
            </IconButton>
          )}
          {trailing}
        </Row>
      </BasicTextField.DecorationBox>
    </BasicTextField>
  )
}
