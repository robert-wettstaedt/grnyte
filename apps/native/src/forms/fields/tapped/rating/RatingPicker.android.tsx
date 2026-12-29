import {
  AnimatedVisibility,
  Box,
  Column,
  EnterTransition,
  ExitTransition,
  Icon,
  Row,
  Text,
} from '@expo/ui/jetpack-compose'
import { alpha, clip, fillMaxWidth, selectable, Shapes, size, testID } from '@expo/ui/jetpack-compose/modifiers'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { useTheme } from '../../../../theme/useTheme'
import { longestNote, ratingHint, starNames, type RatingFieldProps } from './rating'

/** As `RatingPicker.tsx`. Not icon buttons, which cannot tell TalkBack that one of them is selected. */
export function RatingPicker({ name, onChange, value }: RatingFieldProps) {
  const colors = useTheme()
  return (
    <Column horizontalAlignment="center" modifiers={[fillMaxWidth()]} verticalArrangement={{ spacedBy: 8 }}>
      <Row horizontalArrangement={{ spacedBy: 8 }}>
        {starNames().map((star) => (
          <Box
            contentAlignment="center"
            key={star.stars}
            modifiers={[
              size(60, 60),
              clip(Shapes.Circle),
              selectable(star.stars === value, () => onChange(star.stars), 'radioButton'),
              testID(`${name}-${star.stars}`),
            ]}
          >
            <Icon
              contentDescription={star.name}
              size={44}
              source={nativeIcon('star', false) as number}
              tint={colors.tint}
            />
            <AnimatedVisibility
              enterTransition={EnterTransition.fadeIn().plus(EnterTransition.scaleIn({ initialScale: 0.6 }))}
              exitTransition={ExitTransition.fadeOut().plus(ExitTransition.scaleOut({ targetScale: 0.6 }))}
              visible={value != null && star.stars <= value}
            >
              <Icon size={44} source={nativeIcon('star', true) as number} tint={colors.tint} />
            </AnimatedVisibility>
          </Box>
        ))}
      </Row>
      <Box contentAlignment="topCenter" modifiers={[fillMaxWidth()]}>
        <Text modifiers={[alpha(0)]} style={{ textAlign: 'center', typography: 'bodyMedium' }}>
          {longestNote()}
        </Text>
        <Text color={colors.muted} style={{ textAlign: 'center', typography: 'bodyMedium' }}>
          {ratingHint(value) ?? ''}
        </Text>
      </Box>
    </Column>
  )
}
