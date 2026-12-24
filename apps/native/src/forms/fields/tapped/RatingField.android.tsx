import { AnimatedVisibility, Box, EnterTransition, ExitTransition, Icon, Row } from '@expo/ui/jetpack-compose'
import { clip, selectable, Shapes, size, testID } from '@expo/ui/jetpack-compose/modifiers'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useTheme } from '../../../theme/useTheme'
import { useCheck } from '../check/useCheck'
import { FieldRow } from './FieldRow.android'
import { longestNote, ratingHint, starNames, type RatingFieldProps } from './rating'

/** As `RatingField.tsx`. Not icon buttons, which cannot tell TalkBack that one of them is selected. */
export function RatingField(props: RatingFieldProps) {
  const { label, name, onChange, value } = props
  const { failed, note } = useCheck({ ...props, hint: ratingHint(value) })
  const colors = useTheme()
  return (
    <FieldRow failed={failed} label={label} name={name} note={note} room={longestNote(props.optional)}>
      {/* A row of its own, without the gap that `FieldRow` sets between controls. */}
      <Row>
        {starNames().map((star) => (
          <Box
            contentAlignment="center"
            key={star.stars}
            modifiers={[
              // As wide as high for a round ripple. Android widens the touch area to 48 dp by itself.
              size(30, 30),
              clip(Shapes.Circle),
              selectable(
                star.stars === value,
                () => onChange(star.stars === value ? undefined : star.stars),
                'radioButton',
              ),
              testID(`${name}-${star.stars}`),
            ]}
          >
            <Icon
              contentDescription={star.name}
              size={28}
              source={nativeIcon('star', false) as number}
              tint={colors.tint}
            />
            <AnimatedVisibility
              enterTransition={EnterTransition.fadeIn().plus(EnterTransition.scaleIn({ initialScale: 0.6 }))}
              exitTransition={ExitTransition.fadeOut().plus(ExitTransition.scaleOut({ targetScale: 0.6 }))}
              visible={value != null && star.stars <= value}
            >
              <Icon size={28} source={nativeIcon('star', true) as number} tint={colors.tint} />
            </AnimatedVisibility>
          </Box>
        ))}
      </Row>
    </FieldRow>
  )
}
