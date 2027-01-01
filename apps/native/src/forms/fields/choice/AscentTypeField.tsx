import { Button, HStack, Image, Text, VStack, ZStack } from '@expo/ui/swift-ui'
import {
  accessibilityAddTraits,
  accessibilityHidden,
  accessibilityHint,
  accessibilityIdentifier,
  animation,
  Animation,
  background,
  buttonStyle,
  contentShape,
  disabled,
  font,
  foregroundStyle,
  frame,
  hidden,
  lineLimit,
  minimumScaleFactor,
  padding,
  shapes,
  strokeBorder,
} from '@expo/ui/swift-ui/modifiers'
import { useWindowDimensions } from 'react-native'
import { groundOf } from '../../../ascents/types'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { useCheck } from '../check/useCheck'
import { FieldRow } from '../tapped/FieldRow'
import { tileRows, type AscentTypeFieldProps } from './ascentTypes'

const GLYPH = font({ textStyle: 'title3', weight: 'semibold' })
const TILE = shapes.roundedRectangle({ cornerRadius: 12 })

/** How an ascent went, as the web's tiles. SwiftUI's segmented control takes text or icons, not both. */
export function AscentTypeField(props: AscentTypeFieldProps) {
  const { name, onChange, optional, value, waiting = false } = props
  const label = m.ascents_form_typeLabel()
  const colors = useTheme()
  const rows = tileRows(useWindowDimensions().fontScale)
  const { failed, note } = useCheck({ ...props, label })
  const Tile = rows.length === 4 ? HStack : VStack
  return (
    <FieldRow below failed={failed} label={label} name={name} note={note}>
      <VStack modifiers={[padding({ bottom: 4, top: 6 })]} spacing={6}>
        {rows.map((row) => (
          <HStack key={row[0].type} spacing={6}>
            {row.map(({ color, icon, label: word, type }) => {
              const chosen = type === value
              return (
                <Button
                  key={type}
                  modifiers={[
                    // Else a tap anywhere in the row presses all four.
                    buttonStyle('borderless'),
                    accessibilityAddTraits(chosen ? ['isSelected'] : []),
                    accessibilityHint(note ?? ''),
                    accessibilityIdentifier(`${name}-${type}`),
                    disabled(waiting),
                  ]}
                  onPress={() => onChange(chosen && optional ? undefined : type)}
                >
                  <Tile
                    modifiers={[
                      padding({ horizontal: 3, vertical: 10 }),
                      frame({ maxWidth: Infinity, minHeight: 60 }),
                      background(chosen ? groundOf(color) : 'transparent', TILE),
                      strokeBorder({
                        content: chosen ? color : colors.border,
                        cornerRadius: 12,
                        shape: 'roundedRectangle',
                        style: { lineWidth: chosen ? 1.5 : 1 },
                      }),
                      contentShape(TILE),
                      animation(Animation.snappy(), chosen),
                    ]}
                    spacing={6}
                  >
                    <ZStack>
                      {/* The tallest of the four, so that all tiles get its height. */}
                      <Image modifiers={[GLYPH, hidden()]} systemName="bolt.fill" />
                      <Image
                        color={color}
                        modifiers={[GLYPH, accessibilityHidden()]}
                        systemName={nativeIcon(icon.name, 'filled' in icon) as 'bolt'}
                      />
                    </ZStack>
                    <Text
                      modifiers={[
                        font({ textStyle: rows.length === 1 ? 'caption2' : 'footnote', weight: 'semibold' }),
                        foregroundStyle(colors.text),
                        lineLimit(1),
                        minimumScaleFactor(0.8),
                      ]}
                    >
                      {word}
                    </Text>
                  </Tile>
                </Button>
              )
            })}
          </HStack>
        ))}
      </VStack>
    </FieldRow>
  )
}
