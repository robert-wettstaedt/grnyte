import { Text, useWindowDimensions, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useTheme } from '../../theme/useTheme'
import type { Kind } from './kind'

interface Props {
  /** What else there is to say, after the word. */
  facts?: string
  fontSize: number
  /** How far the text grows with the system's text size. */
  grows: number
  kind: Kind
}

/** What kind of thing the name above stands for, as its icon and word. */
export function KindLine({ facts, fontSize, grows, kind }: Props) {
  const { muted, text } = useTheme()
  const scale = Math.min(useWindowDimensions().fontScale, grows)
  return (
    // The text itself has no line height: Android lets it grow past `grows`.
    <View
      style={{ alignItems: 'center', flexDirection: 'row', gap: 5, minHeight: Math.round(fontSize * 1.34) * scale }}
    >
      <Icon color={text} name={kind.icon} size={(fontSize + 1) * scale} />
      {/* One text, so that it shortens as a line. */}
      <Text maxFontSizeMultiplier={grows} numberOfLines={1} style={{ color: muted, flexShrink: 1, fontSize }}>
        <Text style={{ color: text, fontWeight: '600' }}>{kind.word}</Text>
        {facts ? ` · ${facts}` : ''}
      </Text>
    </View>
  )
}
