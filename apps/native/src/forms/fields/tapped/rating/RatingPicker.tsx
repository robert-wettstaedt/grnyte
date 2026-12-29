import { Button, HStack, Text, VStack, ZStack } from '@expo/ui/swift-ui'
import {
  accessibilityAddTraits,
  accessibilityIdentifier,
  animation,
  Animation,
  buttonStyle,
  contentTransition,
  fixedSize,
  font,
  foregroundStyle,
  frame,
  hidden,
  labelStyle,
  multilineTextAlignment,
} from '@expo/ui/swift-ui/modifiers'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { useReducedMotion } from '../../../../loading/reducedMotion'
import { useTheme } from '../../../../theme/useTheme'
import { longestNote, ratingHint, starNames, type RatingFieldProps } from './rating'

const HINT = [
  font({ textStyle: 'subheadline' }),
  multilineTextAlignment('center'),
  fixedSize({ horizontal: false, vertical: true }),
]

/** Three large stars, and what the chosen number of them means. */
export function RatingPicker({ name, onChange, value }: RatingFieldProps) {
  const colors = useTheme()
  const still = useReducedMotion()
  return (
    <VStack modifiers={[frame({ maxWidth: Infinity })]} spacing={12}>
      <HStack spacing={8}>
        {starNames().map((star) => {
          const on = value != null && star.stars <= value
          return (
            <Button
              key={star.stars}
              label={star.name}
              modifiers={[
                buttonStyle('borderless'),
                labelStyle('iconOnly'),
                font({ size: 40 }),
                foregroundStyle(on ? colors.tint : colors.muted),
                frame({ minHeight: 56, minWidth: 60 }),
                contentTransition(still ? 'opacity' : 'symbolEffect'),
                animation(Animation.snappy(), on),
                accessibilityAddTraits(star.stars === value ? ['isSelected'] : []),
                accessibilityIdentifier(`${name}-${star.stars}`),
              ]}
              onPress={() => onChange(star.stars)}
              systemImage={nativeIcon('star', on) as 'star'}
            />
          )
        })}
      </HStack>
      <ZStack alignment="top">
        {/* The longest keeps the sheet's height. */}
        <Text modifiers={[...HINT, hidden()]}>{longestNote()}</Text>
        <Text modifiers={[...HINT, foregroundStyle(colors.muted)]}>{ratingHint(value) ?? ''}</Text>
      </ZStack>
    </VStack>
  )
}
