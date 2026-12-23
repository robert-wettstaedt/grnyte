import { View } from 'react-native'
import { ThemedText } from '../../../../theme/ThemedText'

interface Props {
  align: 'center' | 'flex-end' | 'flex-start'
  /** Every text it can show. */
  options: string[]
  text: string
}

/** A text in a place as wide as its widest option, so that a changing one moves nothing beside it. */
export function SteadyText({ align, options, text }: Props) {
  return (
    <View style={{ alignItems: align }}>
      <ThemedText maxFontSizeMultiplier={2} numberOfLines={1} style={{ fontSize: 15 }}>
        {text}
      </ThemedText>
      <View style={{ height: 0, overflow: 'hidden' }}>
        <ThemedText maxFontSizeMultiplier={2} style={{ fontSize: 15 }}>
          {options.join('\n')}
        </ThemedText>
      </View>
    </View>
  )
}
