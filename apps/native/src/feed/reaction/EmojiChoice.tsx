import { Button, HStack, Image, Text } from '@expo/ui/swift-ui'
import {
  accessibilityAddTraits,
  accessibilityIdentifier,
  accessibilityLabel,
  background,
  buttonStyle,
  contentShape,
  font,
  frame,
  padding,
  shapes,
} from '@expo/ui/swift-ui/modifiers'
import { QUICK_REACTIONS } from '@grnyte/shared/entities/feed/reaction/chips'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { Bubble, type BubbleProps } from '../../ui/bubble/Bubble'

export interface EmojiChoiceProps extends Omit<BubbleProps, 'children'> {
  /** Asks for all emoji. */
  onAll: () => void
  onChoose: (emoji: string) => void
  /** The emoji the reader holds. */
  own: string | undefined
}

/** The five emoji side by side. A tap on the reader's own one takes it back. */
export function EmojiChoice({ onAll, onChoose, own, ...bubble }: EmojiChoiceProps) {
  const { selected, text } = useTheme()
  return (
    <Bubble {...bubble}>
      <HStack modifiers={[padding({ all: 8 })]} spacing={2}>
        {QUICK_REACTIONS.map((emoji) => (
          <Button
            key={emoji}
            modifiers={[
              buttonStyle('plain'),
              accessibilityAddTraits(emoji === own ? ['isSelected'] : []),
              accessibilityIdentifier(`react-${emoji}`),
            ]}
            onPress={() => onChoose(emoji)}
          >
            <Text
              modifiers={[
                font({ size: 28 }),
                frame({ height: 44, width: 44 }),
                background(emoji === own ? selected : 'transparent', shapes.circle()),
                contentShape(shapes.circle()),
              ]}
            >
              {emoji}
            </Text>
          </Button>
        ))}
        <Button
          modifiers={[
            buttonStyle('plain'),
            accessibilityLabel(m.reactions_all()),
            accessibilityIdentifier('react-all'),
          ]}
          onPress={onAll}
        >
          <Image
            color={text}
            modifiers={[frame({ height: 44, width: 44 }), contentShape(shapes.circle())]}
            size={20}
            systemName={nativeIcon('plus') as 'plus'}
          />
        </Button>
      </HStack>
    </Bubble>
  )
}
