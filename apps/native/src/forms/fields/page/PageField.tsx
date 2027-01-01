import { Button, Image, Text, ZStack } from '@expo/ui/swift-ui'
import {
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  accessibilityValue,
  animation,
  Animation,
  contentTransition,
  font,
  foregroundStyle,
  frame,
  geometryGroup,
  hidden,
  id,
  lineLimit,
  opacity,
} from '@expo/ui/swift-ui/modifiers'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useTheme } from '../../../theme/useTheme'
import { FieldRow } from '../tapped/FieldRow'
import { useRowKey } from '../tapped/useRowKey'
import { PREVIEW_LINES, type PageFieldProps } from './page'
import { usePageField } from './usePageField'

/** A row with the start of a long text. A tap opens the page it is typed on. */
export function PageField(props: PageFieldProps) {
  const { label, name, onOpen, waiting } = props
  const colors = useTheme()
  const { duration, failed, hidden: away, note, room, text } = usePageField(props)
  const row = useRowKey(failed)
  const content = (
    <FieldRow below={Boolean(text || room)} failed={failed} label={label} name={name} note={note} plain={waiting}>
      {(text || room) && (
        <ZStack alignment="topLeading">
          {room && <Text modifiers={[lineLimit(PREVIEW_LINES), hidden()]}>{room}</Text>}
          <Text
            modifiers={[
              foregroundStyle(colors.muted),
              lineLimit(PREVIEW_LINES),
              frame({ alignment: 'leading', maxWidth: Infinity }),
              // Else the last text comes back for a moment, under the new one.
              contentTransition('identity'),
              opacity(away ? 0 : 1),
              animation(Animation.easeOut({ duration: duration / 1000 }), away),
              // Only the opacity: in a row that gets lower the text would slide in over the label.
              geometryGroup(),
            ]}
          >
            {text}
          </Text>
        </ZStack>
      )}
      {!waiting && (
        <Image
          modifiers={[
            font({ textStyle: 'footnote', weight: 'semibold' }),
            foregroundStyle({ style: 'tertiary', type: 'hierarchical' }),
          ]}
          systemName={nativeIcon('chevron-right') as 'chevron.right'}
        />
      )}
    </FieldRow>
  )
  // Not a disabled button, whose texts the system pales.
  if (waiting) return content
  return (
    <Button
      key={row}
      modifiers={[
        // Else the button's tint colors the row's words.
        foregroundStyle(colors.text),
        accessibilityIdentifier(name),
        accessibilityLabel(label),
        accessibilityValue(text),
        accessibilityHint(note ?? ''),
        // The one inside, of `FieldRow`, is not found once the row is dropped.
        id(name),
      ]}
      onPress={onOpen}
    >
      {content}
    </Button>
  )
}
