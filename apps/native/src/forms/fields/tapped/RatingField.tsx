import { Button, HStack } from '@expo/ui/swift-ui'
import {
  accessibilityAddTraits,
  accessibilityHint,
  accessibilityIdentifier,
  animation,
  Animation,
  buttonStyle,
  contentTransition,
  font,
  foregroundStyle,
  frame,
  labelStyle,
  padding,
} from '@expo/ui/swift-ui/modifiers'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { useTheme } from '../../../theme/useTheme'
import { useCheck } from '../check/useCheck'
import { FieldRow } from './FieldRow'
import { longestNote, ratingHint, starNames, type RatingFieldProps } from './rating'

/** One to three stars. A tap on the current rating clears it. */
export function RatingField(props: RatingFieldProps) {
  const { label, name, onChange, value } = props
  const colors = useTheme()
  const still = useReducedMotion()
  const { failed, note } = useCheck({ ...props, hint: ratingHint(value) })
  return (
    <FieldRow failed={failed} label={label} name={name} note={note} room={longestNote(props.optional)}>
      {/* As close as the web's. The last star stands on the row's edge. */}
      <HStack modifiers={[padding({ trailing: -1, vertical: -5 })]} spacing={0}>
        {starNames().map((star) => {
          const on = value != null && star.stars <= value
          return (
            <Button
              key={star.stars}
              label={star.name}
              modifiers={[
                // Else a tap anywhere in the row presses all three.
                buttonStyle('borderless'),
                labelStyle('iconOnly'),
                font({ textStyle: 'title2' }),
                foregroundStyle(on ? colors.tint : colors.muted),
                padding({ horizontal: 1 }),
                frame({ minHeight: 44 }),
                contentTransition(still ? 'opacity' : 'symbolEffect'),
                animation(Animation.snappy(), on),
                accessibilityAddTraits(star.stars === value ? ['isSelected'] : []),
                accessibilityHint(note ?? ''),
                accessibilityIdentifier(`${name}-${star.stars}`),
              ]}
              onPress={() => onChange(star.stars === value ? undefined : star.stars)}
              systemImage={nativeIcon('star', on) as 'star'}
            />
          )
        })}
      </HStack>
    </FieldRow>
  )
}
