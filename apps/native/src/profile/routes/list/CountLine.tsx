import type { ReactNode } from 'react'
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { LoadingText } from '../../../loading/LoadingText'
import { useTheme } from '../../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../../ui/a11y/textScale'
import { GROUP } from '../../../ui/group'

interface Props {
  /** At the end of the line. */
  control?: ReactNode
  style?: StyleProp<ViewStyle>
  /** How many there are, in words. A bar stands for it while that is not known. */
  value: string | undefined
}

/** Above the rows of a list's page: how many there are. */
export function CountLine({ control, style, value }: Props) {
  const { muted } = useTheme()
  return (
    <View style={[styles.head, style]}>
      {/* The bar takes no room by itself: in large text the control would stand on it. */}
      <View style={[styles.count, value == null && styles.waiting]}>
        <LoadingText
          maxFontSizeMultiplier={MAX_TEXT_SCALE}
          style={[styles.text, { color: muted }]}
          value={value}
          width="100%"
        />
      </View>
      {control}
    </View>
  )
}

const styles = StyleSheet.create({
  count: { flexShrink: 1 },
  head: {
    alignItems: 'center',
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
    minHeight: 18,
    paddingHorizontal: GROUP.margin + GROUP.padding,
    paddingTop: 12,
  },
  text: { fontSize: 13, lineHeight: 18 },
  waiting: { width: 80 },
})
