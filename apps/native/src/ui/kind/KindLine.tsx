import { Text, useWindowDimensions, View, type TextProps } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useTheme } from '../../theme/useTheme'
import type { Kind } from './kind'

interface Props extends Pick<TextProps, 'numberOfLines'> {
  /** What else there is to say, after the word. */
  facts?: string
  fontSize: number
  /** How far the text grows with the system's text size. Left out, all the way. */
  grows?: number
  kind: Kind
}

/** What kind of thing the name above stands for, as its icon and word. */
export function KindLine({ facts, fontSize, grows = Infinity, kind, numberOfLines = 1 }: Props) {
  const { muted, text } = useTheme()
  const scale = Math.min(useWindowDimensions().fontScale, grows)
  const icon = fontSize + 1
  const line = Math.round(fontSize * 1.34)
  // The text itself has a line height only for several lines: Android lets it grow past `grows`.
  const single = numberOfLines === 1
  return (
    <View
      style={{ alignItems: single ? 'center' : 'flex-start', flexDirection: 'row', gap: 5, minHeight: line * scale }}
    >
      {/* Level with the first line. */}
      <View style={{ paddingTop: single ? 0 : ((line - icon) / 2) * scale }}>
        <Icon color={text} name={kind.icon} size={icon * scale} />
      </View>
      {/* One text, so that it shortens as a line. */}
      <Text
        maxFontSizeMultiplier={grows === Infinity ? undefined : grows}
        numberOfLines={numberOfLines}
        style={{ color: muted, flexShrink: 1, fontSize, lineHeight: single ? undefined : line }}
      >
        <Text style={{ color: text, fontWeight: '600' }}>{kind.word}</Text>
        {facts ? ` · ${facts}` : ''}
      </Text>
    </View>
  )
}
