import { Text, View } from 'react-native'
import { Avatar } from '../../profile/Avatar'
import { useTheme } from '../../theme/useTheme'
import type { ConflictAuthorProps } from './ConflictAuthor'
import { SIZE, useFirstLine } from './firstLine'

export function ConflictAuthor({ author, said }: ConflictAuthorProps) {
  const { muted } = useTheme()
  const top = useFirstLine()
  return (
    <View accessibilityLabel={said} accessible style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 16 }}>
      <View style={{ marginTop: top.avatar }}>
        <Avatar name={author} size={SIZE} />
      </View>
      <Text style={{ color: muted, flex: 1, fontSize: 12, lineHeight: 16, marginTop: top.text }}>{said}</Text>
    </View>
  )
}
