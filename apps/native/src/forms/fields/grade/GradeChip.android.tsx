import {
  AnimatedVisibility,
  Box,
  EnterTransition,
  ExitTransition,
  Icon,
  RNHostView,
  Row,
  Text,
} from '@expo/ui/jetpack-compose'
import {
  alpha,
  clickable,
  clip,
  defaultMinSize,
  matchParentSize,
  padding,
  semantics,
  Shapes,
  testID,
} from '@expo/ui/jetpack-compose/modifiers'
import { getGradeColor, GRADE_TEXT_COLORS } from '@grnyte/shared/theme/colors'
import { useWindowDimensions } from 'react-native'
import Animated from 'react-native-reanimated'
import { nativeIcon } from '../../../icons/nativeIcon'
import type { GradeChipProps } from './grade'
import { RollingText } from './RollingText.android'
import { useChipLook } from './useChipLook'

const NAME = { fontWeight: '500', typography: 'bodyLarge' } as const

type AndroidChipProps = GradeChipProps & { name: string; onPress: () => void; spoken: string }

/** As `GradeChip.tsx`, and the button that opens the menu. */
export function GradeChip({ easier, gradeId, label, name, onPress, spoken }: AndroidChipProps) {
  const { empty, ink, muted, still, widest } = useChipLook(gradeId)
  const { scale } = useWindowDimensions()
  return (
    <Box>
      {/* React Native draws it: Expo UI has no dashes on Android and never blends a background. The key: transparent
          would blend into the first grade as a dark shade, and dashes turn solid at a new display density. */}
      <RNHostView key={empty ? `empty ${scale}` : 'grade'} modifiers={[matchParentSize()]}>
        <Animated.View
          pointerEvents="none"
          style={[
            { borderRadius: 10, flex: 1 },
            empty
              ? { borderColor: muted, borderStyle: 'dashed', borderWidth: 1.5 }
              : {
                  backgroundColor: getGradeColor(gradeId),
                  // Compose starts the characters about 0.2 s later, so the color starts gently and lasts as long.
                  transitionDuration: still ? 0 : 450,
                  transitionProperty: 'backgroundColor',
                  transitionTimingFunction: 'ease-in-out',
                },
          ]}
        />
      </RNHostView>
      <Row
        horizontalArrangement={{ spacedBy: 4 }}
        modifiers={[
          clip(Shapes.RoundedCorner(10)),
          clickable(onPress),
          defaultMinSize({ minHeight: 40 }),
          padding(14, 0, 8, 0),
          semantics({ contentDescription: spoken }),
          testID(name),
        ]}
        verticalAlignment="center"
      >
        <Box contentAlignment="center">
          <Text modifiers={[alpha(0)]} style={NAME}>
            {widest}
          </Text>
          <RollingText color={ink} down={easier} style={NAME} text={label} />
        </Box>
        <Box>
          {/* A tint cannot blend, so the arrow in the new ink fades over the old one. */}
          {[...new Set([muted, ...GRADE_TEXT_COLORS])].map((tint) => (
            <AnimatedVisibility
              enterTransition={EnterTransition.fadeIn()}
              exitTransition={ExitTransition.fadeOut()}
              key={tint}
              visible={tint === ink}
            >
              <Icon size={20} source={nativeIcon('chevron-down') as number} tint={tint} />
            </AnimatedVisibility>
          ))}
        </Box>
      </Row>
    </Box>
  )
}
