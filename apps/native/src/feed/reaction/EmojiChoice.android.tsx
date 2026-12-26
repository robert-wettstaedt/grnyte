import { Box, Icon, Row, Text } from '@expo/ui/jetpack-compose'
import {
  background,
  clickable,
  clip,
  padding,
  selectable,
  Shapes,
  size,
  testID,
} from '@expo/ui/jetpack-compose/modifiers'
import { QUICK_REACTIONS } from '@grnyte/shared/entities/feed/reaction/chips'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { Bubble } from '../../ui/bubble/Bubble'
import type { EmojiChoiceProps } from './EmojiChoice'

/** As `EmojiChoice.tsx`. */
export function EmojiChoice({ onAll, onChoose, own, ...bubble }: EmojiChoiceProps) {
  const { selected, text } = useTheme()
  return (
    <Bubble {...bubble}>
      <Row modifiers={[padding(8, 4, 8, 4)]}>
        {QUICK_REACTIONS.map((emoji) => {
          const choose = () => onChoose(emoji)
          return (
            <Box
              contentAlignment="center"
              key={emoji}
              modifiers={[
                size(48, 48),
                clip(Shapes.Circle),
                ...(emoji === own ? [background(selected), selectable(true, choose)] : [clickable(choose)]),
                testID(`react-${emoji}`),
              ]}
            >
              <Text style={{ fontSize: 26 }}>{emoji}</Text>
            </Box>
          )
        })}
        <Box
          contentAlignment="center"
          modifiers={[size(48, 48), clip(Shapes.Circle), clickable(onAll), testID('react-all')]}
        >
          <Icon contentDescription={m.reactions_all()} size={24} source={nativeIcon('plus') as number} tint={text} />
        </Box>
      </Row>
    </Bubble>
  )
}
