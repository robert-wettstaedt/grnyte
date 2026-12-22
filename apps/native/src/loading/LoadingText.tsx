import { Text, View, type DimensionValue, type StyleProp, type TextProps, type TextStyle } from 'react-native'
import { Placeholder } from './Placeholder'

type Props = Omit<TextProps, 'children' | 'numberOfLines' | 'style'> & {
  /** The text's look. Layout such as `flex` or a margin goes on a parent, which holds either state. */
  style?: StyleProp<TextStyle>
  /** The text, or nothing while it loads. Text the tapped row carried is passed here at once. */
  value: null | string | undefined
  /** How wide the bar is while the text is missing. */
  width?: DimensionValue
}

/** One line of text, or a bar in the line box the same style and props lay out, so both are the same height at every text size. */
export function LoadingText({ style, value, width = '60%', ...text }: Props) {
  if (value != null) {
    return (
      <Text {...text} numberOfLines={1} style={style}>
        {value}
      </Text>
    )
  }
  return (
    <View style={{ justifyContent: 'center' }}>
      <Text {...text} accessible={false} importantForAccessibility="no" numberOfLines={1} style={style}>
        {' '}
      </Text>
      <Placeholder style={{ height: '60%', position: 'absolute', width }} />
    </View>
  )
}
