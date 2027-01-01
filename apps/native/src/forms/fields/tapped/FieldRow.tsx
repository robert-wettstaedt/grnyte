import { HStack, Text, VStack, ZStack } from '@expo/ui/swift-ui'
import {
  accessibilityHidden,
  accessibilityIdentifier,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  hidden,
  id,
  layoutPriority,
} from '@expo/ui/swift-ui/modifiers'
import type { ReactNode } from 'react'
import { useWindowDimensions } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import { LARGE_TEXT } from '../../../ui/a11y/textScale'
import { useRowKey } from './useRowKey'

export type FieldRowProps = {
  /** The control stands below its label, as wide as the row, or beside it. Decided by the text size unless given. */
  below?: boolean
  children: ReactNode
  failed: boolean
  /** Left out where the control draws its own, as a picker does. */
  label?: string
  name: string
  note?: string
  /** No control says the note as its hint, so the note is read itself. */
  plain?: boolean
  /** The longest note there can be. Its height is kept free, but not in large text, where that would be a hole. */
  room?: string
}

/** A row of the form's group on iPhone: label, control, and the field's last line below them over the full width. */
export function FieldRow({ below, children, failed, label, name, note, plain, room }: FieldRowProps) {
  const colors = useTheme()
  const { fontScale, height } = useWindowDimensions()
  const large = fontScale > LARGE_TEXT
  const stacked = below ?? large
  const row = useRowKey(failed)
  // As in `TextField`: on a phone in landscape the keyboard covers what stands below.
  const beside = height < 500 && failed && label != null
  const control = (
    // As high as the system's date picker, so that a value coming or going does not move the rows below.
    <HStack
      modifiers={[frame({ alignment: stacked ? 'leading' : 'trailing', maxWidth: Infinity, minHeight: 34 })]}
      spacing={12}
    >
      {children}
    </HStack>
  )
  const title = (
    <Text modifiers={[layoutPriority(1), ...(failed ? [foregroundStyle(colors.error)] : [])]}>
      {label ?? ''}
      {beside && `\u2002${note}`}
    </Text>
  )
  return (
    <VStack
      alignment="leading"
      key={row}
      modifiers={[frame({ alignment: 'leading', maxWidth: Infinity }), id(name)]}
      spacing={4}
    >
      {label == null && control}
      {label != null && stacked && title}
      {label != null && stacked && control}
      {label != null && !stacked && (
        <HStack spacing={8}>
          {title}
          {control}
        </HStack>
      )}
      {(note != null || (room != null && !large)) && !beside && (
        <ZStack alignment="topLeading">
          {room != null && !large && <Text modifiers={[font({ textStyle: 'footnote' }), hidden()]}>{room}</Text>}
          <Text
            modifiers={[
              accessibilityIdentifier(`${name}-note`),
              // The control says it as its hint.
              accessibilityHidden(!plain),
              // Large text loses its last line otherwise.
              fixedSize({ horizontal: false, vertical: true }),
              font({ textStyle: 'footnote' }),
              foregroundStyle(failed ? colors.error : colors.muted),
            ]}
          >
            {note ?? ''}
          </Text>
        </ZStack>
      )}
    </VStack>
  )
}
