import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { Arrow } from '../../ascents/row/opening/Arrow'
import { ToggleRow, UNSPOKEN } from '../../ascents/row/opening/ToggleRow'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { SWAP } from '../../ui/motion/useLayoutMotion'

interface Props {
  expanded: boolean
  /** Where the text of the rows above starts. */
  indent: number
  onToggle: () => void
  /** What stands behind it while it is closed. */
  text: string
}

/** The last row of an entry's group: it opens the rows the entry leaves out, and closes them again. */
export function MoreRow({ expanded, indent, onToggle, text }: Props) {
  const { muted, surface } = useTheme()
  const label = expanded ? m.common_showLess() : text
  return (
    <ToggleRow
      expanded={expanded}
      first={false}
      ground={surface}
      indent={indent}
      label={label}
      last
      onToggle={onToggle}
      testID="moreRows"
    >
      <View {...UNSPOKEN} style={[styles.line, { paddingLeft: indent }]}>
        <LayoutAnimationConfig skipEntering>
          <Animated.Text {...SWAP} key={String(expanded)} style={[styles.text, { color: muted }]}>
            {label}
          </Animated.Text>
        </LayoutAnimationConfig>
        <Arrow expanded={expanded} shown />
      </View>
    </ToggleRow>
  )
}

const styles = StyleSheet.create({
  line: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  text: { flex: 1, fontSize: 13, lineHeight: 18 },
})
