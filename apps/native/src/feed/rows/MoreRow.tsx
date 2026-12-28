import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { Arrow } from '../../ascents/row/opening/Arrow'
import { ToggleRow, UNSPOKEN } from '../../ascents/row/opening/ToggleRow'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { BADGE, PICTURE_GAP } from '../../ui/group'
import { SWAP } from '../../ui/motion/useLayoutMotion'

/** Where the text of the rows above starts. */
const INDENT = BADGE + PICTURE_GAP

interface Props {
  expanded: boolean
  last: boolean
  onToggle: () => void
  /** What stands behind it while it is closed. */
  text: string
}

/** Below the rows of an entry's group: it opens those the entry leaves out, and closes them again. */
export function MoreRow({ expanded, last, onToggle, text }: Props) {
  const { muted, surface } = useTheme()
  const label = expanded ? m.common_showLess() : text
  return (
    <ToggleRow
      expanded={expanded}
      first={false}
      ground={surface}
      indent={INDENT}
      label={label}
      last={last}
      onToggle={onToggle}
      testID="moreRows"
    >
      <View {...UNSPOKEN} style={styles.line}>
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
  line: { alignItems: 'center', flexDirection: 'row', gap: 8, paddingLeft: INDENT },
  text: { flex: 1, fontSize: 13, lineHeight: 18 },
})
