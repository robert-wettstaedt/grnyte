import { HStack, RNHostView, Text } from '@expo/ui/swift-ui'
import {
  accessibilityElement,
  accessibilityLabel,
  alignmentGuide,
  font,
  foregroundStyle,
  padding,
} from '@expo/ui/swift-ui/modifiers'
import { View } from 'react-native'
import { Avatar } from '../../profile/Avatar'
import { useTheme } from '../../theme/useTheme'
import { SIZE, useFirstLine } from './firstLine'

export interface ConflictAuthorProps {
  author: null | string | undefined
  said: string
}

/** Who changed a field, and when: their avatar, name and the time. */
export function ConflictAuthor({ author, said }: ConflictAuthorProps) {
  const { muted } = useTheme()
  const top = useFirstLine()
  return (
    <HStack
      alignment="top"
      modifiers={[
        accessibilityElement('ignore'),
        accessibilityLabel(said),
        // The row's separator starts at the avatar, not at the name.
        alignmentGuide('listRowSeparatorLeading', 0),
      ]}
      spacing={6}
    >
      <RNHostView matchContents>
        <View style={{ paddingTop: top.avatar }}>
          <Avatar name={author} size={SIZE} />
        </View>
      </RNHostView>
      <Text modifiers={[font({ textStyle: 'footnote' }), foregroundStyle(muted), padding({ top: top.text })]}>
        {said}
      </Text>
    </HStack>
  )
}
