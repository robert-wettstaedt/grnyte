import { AnimatedVisibility, Box, EnterTransition, ExitTransition, Icon, Text } from '@expo/ui/jetpack-compose'
import { alpha, clickable, testID, tween, weight } from '@expo/ui/jetpack-compose/modifiers'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useReducedMotion } from '../../../loading/reducedMotion'
import { useTheme } from '../../../theme/useTheme'
import { IN, OUT } from '../fade/durations'
import { FieldRow } from '../tapped/FieldRow.android'
import { PREVIEW_LINES, type PageFieldProps } from './page'
import { usePageField } from './usePageField'

/** As `PageField.tsx`, in the look of Material's filled field. */
export function PageField(props: PageFieldProps) {
  const { label, name, onOpen, waiting } = props
  const colors = useTheme()
  // Compose drops its fades with the system's animations, which would leave a gap between the two texts.
  const { failed, hidden, note, room, text } = usePageField(props, !useReducedMotion())
  return (
    <FieldRow
      below={Boolean(text || room)}
      failed={failed}
      label={label}
      modifiers={[...(waiting ? [] : [clickable(onOpen)]), testID(name)]}
      name={name}
      note={note}
    >
      {(text || room) && (
        <Box modifiers={[weight(1)]}>
          <AnimatedVisibility
            enterTransition={EnterTransition.fadeIn({ animationSpec: tween({ durationMillis: IN }) })}
            exitTransition={ExitTransition.fadeOut({ animationSpec: tween({ durationMillis: OUT }) })}
            visible={!hidden}
          >
            <Text color={colors.muted} maxLines={PREVIEW_LINES} overflow="ellipsis" style={{ typography: 'bodyLarge' }}>
              {text}
            </Text>
          </AnimatedVisibility>
          {/* The fade takes the text out of the row, so both versions keep their height here. After it: Compose knows a child
              by its place, and would start the fade anew. */}
          {room != null &&
            [text, room].map((sized, index) => (
              <Text key={index} maxLines={PREVIEW_LINES} modifiers={[alpha(0)]} style={{ typography: 'bodyLarge' }}>
                {sized}
              </Text>
            ))}
        </Box>
      )}
      {!waiting && <Icon source={nativeIcon('chevron-right') as number} tint={colors.muted} />}
    </FieldRow>
  )
}
