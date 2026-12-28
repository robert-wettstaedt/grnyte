import { StyleSheet } from 'react-native'
import { ThemedText } from '../../../theme/ThemedText'
import { useTheme } from '../../../theme/useTheme'
import { GROUP } from '../../../ui/group'

/** Who last changed a route, as the page's last words. Text until the change log has a page (`audit-log` in `ui/gaps.ts`). */
export function UpdatedLine({ text }: { text: string }) {
  return <ThemedText style={[styles.line, { color: useTheme().muted }]}>{text}</ThemedText>
}

const styles = StyleSheet.create({
  line: { fontSize: 13, lineHeight: 18, paddingHorizontal: GROUP.margin, paddingTop: 24 },
})
