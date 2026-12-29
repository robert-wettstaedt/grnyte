import { HStack, Image, Text, ZStack } from '@expo/ui/swift-ui'
import {
  animation,
  Animation,
  background,
  contentShape,
  contentTransition,
  font,
  foregroundStyle,
  frame,
  hidden,
  padding,
  shapes,
  strokeBorder,
} from '@expo/ui/swift-ui/modifiers'
import { getGradeColor } from '@grnyte/shared/theme/colors'
import { nativeIcon } from '../../../icons/nativeIcon'
import type { GradeChipProps } from './grade'
import { useChipLook } from './useChipLook'

const NAME = font({ textStyle: 'body', weight: 'semibold' })

/** A grade in the colour of its band, or a dashed outline while there is none. The arrow shows that it `opens` a menu. */
export function GradeChip({ easier, gradeId, label, opens }: GradeChipProps & { opens?: boolean }) {
  const { empty, ink, muted, still, widest } = useChipLook(gradeId, opens)
  return (
    // Another chip than the empty one: its outline and its word would blend into the first grade.
    <HStack
      key={empty ? 'empty' : 'grade'}
      modifiers={[
        padding({ horizontal: 12, vertical: 6 }),
        // In the sheet as high as minus and plus beside it.
        frame({ minHeight: opens ? 46 : 34 }),
        // An empty one has no ground to touch.
        contentShape(shapes.rectangle()),
        foregroundStyle(ink),
        background(empty ? 'transparent' : getGradeColor(gradeId), shapes.roundedRectangle({ cornerRadius: 10 })),
        strokeBorder({
          content: empty ? muted : 'transparent',
          cornerRadius: 10,
          shape: 'roundedRectangle',
          style: { dash: [4, 3], lineWidth: 1.5 },
        }),
        animation(Animation.snappy(), gradeId ?? 0),
      ]}
      spacing={5}
    >
      <ZStack>
        {/* iOS cuts a chip that grows until its menu has closed. */}
        <Text modifiers={[NAME, hidden()]}>{widest}</Text>
        <Text
          modifiers={[
            NAME,
            still ? contentTransition('opacity') : contentTransition('numericText', { countsDown: easier }),
          ]}
        >
          {label}
        </Text>
      </ZStack>
      {opens && (
        <Image
          modifiers={[font({ textStyle: 'caption', weight: 'semibold' })]}
          systemName={nativeIcon('chevron-down') as 'chevron.down'}
        />
      )}
    </HStack>
  )
}
