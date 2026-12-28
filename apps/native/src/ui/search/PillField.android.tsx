import { Icon } from '@expo/ui'
import {
  BasicTextField,
  Box,
  IconButton,
  Row,
  Text,
  useMaterialColors,
  useNativeState,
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
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import type { SearchFieldRef } from './SearchFieldRef'

/** Height, text and margin are Google Maps': Material's own field is taller, with smaller text. */
const SIZE = 20

interface Props {
  label: string
  /** People are searched: each word starts with a capital. */
  names?: boolean
  /** Stands in the magnifier's place while it is given: the way out of a search being typed. */
  onBack?: () => void
  onFocus?: (focused: boolean) => void
  onSearch: (text: string) => void
  /** The keyboard's Search key. */
  onSubmit?: (text: string) => void
  placeholder: string
  ref?: Ref<SearchFieldRef>
  /** What is searched when the field appears: after that it keeps its own text. */
  start?: string
  /** A button at the end. */
  trailing?: ReactNode
}

/** A field that looks like Material's search bar, which itself has no place for a button. Goes inside a `Host`. */
export function PillField({
  label,
  names = false,
  onBack,
  onFocus,
  onSearch,
  onSubmit,
  placeholder,
  ref,
  start = '',
  trailing,
}: Props) {
  const { onSurface, onSurfaceVariant, primary, surfaceContainerHigh } = useMaterialColors()
  const field = useRef<TextFieldRef>(null)
  // As state, not `setText` at mount: Compose takes that call only once it has drawn the field.
  const value = useNativeState(start)
  const selection = useNativeState({ end: start.length, start: start.length })
  const [filled, setFilled] = useState(start !== '')
  const blur = () => void field.current?.blur()
  const change = (text: string) => {
    setFilled(text !== '')
    onSearch(text)
  }
  // No list of what it depends on: `change` is a new one each time.
  useImperativeHandle(ref, () => ({
    blur,
    end: () => {
      void field.current?.clear()
      change('')
      blur()
    },
    setText: (text) => {
      // Only typing reports a change.
      void field.current?.setText(text)
      change(text)
    },
  }))
  useEffect(() => {
    // Back only closes the keyboard, and would leave a field that nobody types in with the focus.
    const hidden = Keyboard.addListener('keyboardDidHide', blur)
    return () => hidden.remove()
  }, [])

  return (
    <BasicTextField
      cursorColor={primary}
      keyboardActions={{ onSearch: onSubmit }}
      keyboardOptions={{ autoCorrectEnabled: false, capitalization: names ? 'words' : 'none', imeAction: 'search' }}
      modifiers={[fillMaxWidth(), semantics({ contentDescription: label })]}
      onFocusChanged={onFocus}
      onValueChange={change}
      ref={field}
      selection={selection}
      singleLine
      textStyle={{ color: onSurface, fontSize: SIZE }}
      value={value}
    >
      <BasicTextField.DecorationBox>
        <Row
          modifiers={[
            fillMaxWidth(),
            defaultMinSize({ minHeight: 48 }),
            clip(Shapes.Circle),
            background(surfaceContainerHigh),
            padding(onBack == null ? 16 : 4, 0, 0, 0),
          ]}
          verticalAlignment="center"
        >
          {onBack == null ? (
            <Icon color={onSurfaceVariant} name={nativeIcon('search')} size={24} />
          ) : (
            <IconButton onClick={onBack}>
              <Icon accessibilityLabel={m.common_back()} name={nativeIcon('arrow-left')} size={24} />
            </IconButton>
          )}
          <Box contentAlignment="centerStart" modifiers={[weight(1), padding(onBack == null ? 12 : 0, 0, 0, 0)]}>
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
