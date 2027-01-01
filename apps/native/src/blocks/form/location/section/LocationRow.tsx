import { Button, HStack, Image, ProgressView, Text, VStack } from '@expo/ui/swift-ui'
import { accessibilityIdentifier, disabled, font, foregroundStyle, frame, id } from '@expo/ui/swift-ui/modifiers'
import { useWindowDimensions } from 'react-native'
import { useRowKey } from '../../../../forms/fields/tapped/useRowKey'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { useTheme } from '../../../../theme/useTheme'
import type { LocationRowProps } from './row'

/** A row that does something, in the tint as in the system's own forms. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its states have stories
export function LocationRow({
  busy = false,
  destructive,
  failed,
  field,
  icon,
  label,
  name,
  note,
  onPress,
}: LocationRowProps) {
  const colors = useTheme()
  const row = useRowKey(failed)
  // The icon grows with the text, so its column does too.
  const width = 24 * Math.max(useWindowDimensions().fontScale, 1)
  const ink = busy ? colors.muted : destructive ? colors.error : colors.tint
  return (
    <Button
      key={row}
      modifiers={[accessibilityIdentifier(name), disabled(busy), id(field ?? name)]}
      onPress={onPress}
      role={destructive ? 'destructive' : undefined}
    >
      <HStack modifiers={[frame({ alignment: 'leading', maxWidth: Infinity })]} spacing={12}>
        {busy ? (
          <ProgressView modifiers={[frame({ width })]} />
        ) : (
          <Image
            modifiers={[font({ textStyle: 'body' }), foregroundStyle(ink), frame({ width })]}
            systemName={nativeIcon(icon) as 'map'}
          />
        )}
        <VStack alignment="leading" spacing={2}>
          <Text modifiers={[foregroundStyle(ink)]}>{label}</Text>
          {note != null && (
            <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(failed ? colors.error : colors.muted)]}>
              {note}
            </Text>
          )}
        </VStack>
      </HStack>
    </Button>
  )
}
