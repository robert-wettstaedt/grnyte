import { Button, Image, Text } from '@expo/ui/swift-ui'
import {
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  accessibilityValue,
  font,
  foregroundStyle,
  frame,
  lineLimit,
} from '@expo/ui/swift-ui/modifiers'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useTheme } from '../../../theme/useTheme'
import { FieldRow } from '../tapped/FieldRow'
import { PREVIEW_LINES, type PageFieldProps } from './page'
import { usePageField } from './usePageField'

/** A row with the start of a long text. A tap opens the page it is typed on. */
export function PageField(props: PageFieldProps) {
  const { label, name, onOpen } = props
  const colors = useTheme()
  const { failed, note, text } = usePageField(props)
  return (
    <Button
      modifiers={[
        // Else the button's tint colors the row's words.
        foregroundStyle(colors.text),
        accessibilityIdentifier(name),
        accessibilityLabel(label),
        accessibilityValue(text),
        accessibilityHint(note ?? ''),
      ]}
      onPress={onOpen}
    >
      <FieldRow below={text !== ''} failed={failed} label={label} name={name} note={note}>
        {text !== '' && (
          <Text
            modifiers={[
              foregroundStyle(colors.muted),
              lineLimit(PREVIEW_LINES),
              frame({ alignment: 'leading', maxWidth: Infinity }),
            ]}
          >
            {text}
          </Text>
        )}
        <Image
          modifiers={[
            font({ textStyle: 'footnote', weight: 'semibold' }),
            foregroundStyle({ style: 'tertiary', type: 'hierarchical' }),
          ]}
          systemName={nativeIcon('chevron-right') as 'chevron.right'}
        />
      </FieldRow>
    </Button>
  )
}
