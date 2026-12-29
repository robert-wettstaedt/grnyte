import { HeaderHeightContext } from 'expo-router/react-navigation'
import { use, useEffect, useImperativeHandle, useRef, useState } from 'react'
import {
  Keyboard,
  Platform,
  PlatformColor,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type TextInputInstance,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useTheme } from '../../../theme/useTheme'
import { useKeyboard } from '../../useKeyboard'
import type { TextPageProps } from './page'

const IOS = Platform.OS === 'ios'

/**
 * The text area of a page with one long text: it fills the page above the keyboard and starts with it. The system's text
 * view scrolls and follows the caret by itself.
 */
export function TextPage({ clearing, label, name, onChangeText, placeholder, title, value }: TextPageProps) {
  const colors = useTheme()
  const insets = useSafeAreaInsets()
  // On iOS the page starts under its clear bar. The text view makes room for that only once its text is long enough to
  // scroll.
  const bar = IOS ? (use(HeaderHeightContext) ?? 0) : 0
  const [width, setWidth] = useState(0)
  const input = useRef<TextInputInstance>(null)
  const caret = useRef({ end: value.length, start: value.length })
  useImperativeHandle(clearing, () => ({
    clear: () => {
      caret.current = { end: 0, start: 0 }
      input.current?.clear()
    },
  }))
  const keyboard = useKeyboard()
  const { fontScale, height } = useWindowDimensions()
  // A new text color or size writes `defaultValue` into the field again, so it is then the current text. Android does
  // that before this renders, so there it always is.
  const look = `${colors.text} ${fontScale}`
  const [written, setWritten] = useState({ look, text: value })
  if (written.look !== look) {
    setWritten({ look, text: value })
  }
  // An iPad's window can end above the keyboard. Android counts the keyboard from above the navigation bar.
  const overlap = keyboard == null ? 0 : IOS ? height - keyboard.screenY : keyboard.height + insets.bottom
  const covered = overlap > 0 ? overlap + 8 : 0
  // A tablet or a phone on its side keeps a readable width, and scrolls from the page's edges too.
  const side = (width - 640) / 2
  const gutters = { paddingLeft: Math.max(side, insets.left + 16), paddingRight: Math.max(side, insets.right + 16) }

  // iOS does not follow the caret when the page gets shorter. Setting the selection scrolls to it, but not right after
  // the change, so it waits until the keyboard has arrived.
  useEffect(() => {
    if (!IOS) {
      return
    }
    const shown = Keyboard.addListener('keyboardDidShow', () =>
      input.current?.setSelection(caret.current.start, caret.current.end),
    )
    return () => shown.remove()
  }, [])

  return (
    <View
      style={{
        // Raised in a sheet, as the form's own background. No role of the theme names it.
        backgroundColor: IOS ? PlatformColor('systemBackground') : colors.background,
        flex: 1,
        paddingBottom: covered,
        paddingTop: bar,
      }}
    >
      {title != null && (
        <Text
          accessibilityRole="header"
          style={{
            color: colors.text,
            fontSize: 24,
            paddingTop: 24,
            ...gutters,
          }}
        >
          {title}
        </Text>
      )}
      <TextInput
        accessibilityLabel={label}
        autoFocus
        defaultValue={IOS ? written.text : value}
        multiline
        onChangeText={onChangeText}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        onSelectionChange={({ nativeEvent }) => {
          caret.current = nativeEvent.selection
        }}
        placeholder={placeholder}
        placeholderTextColor={colors.muted}
        ref={input}
        selectionColor={colors.tint}
        style={{
          color: colors.text,
          flex: 1,
          fontSize: 17,
          paddingBottom: IOS || covered > 0 ? 16 : insets.bottom + 16,
          paddingTop: 16,
          textAlignVertical: 'top',
          ...gutters,
        }}
        testID={name}
      />
    </View>
  )
}
