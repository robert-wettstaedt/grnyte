import { Text, type TextProps } from 'react-native'
import { useTheme } from './useTheme'

/** Text in the theme's colour: plain text is black on iOS in both appearances. */
export function ThemedText({ style, ...props }: TextProps) {
  return <Text {...props} style={[{ color: useTheme().text }, style]} />
}
