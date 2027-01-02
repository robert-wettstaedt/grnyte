import { StyleSheet, View } from 'react-native'
import { ActionButton } from '../../auth/ui/ActionButton'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { GROUP } from '../../ui/group'
import type { ContentNoticeProps } from '../../ui/notice/props'

type Props = Partial<Pick<ContentNoticeProps, 'action' | 'description' | 'title'>>

/** Why a part of the page is empty, inside its card: `ContentNotice` is for a whole page. */
export function SectionNote({ action, description, title }: Props) {
  const { muted } = useTheme()
  return (
    <View style={styles.note}>
      {title != null && <ThemedText style={styles.title}>{title}</ThemedText>}
      {description != null && <ThemedText style={[styles.description, { color: muted }]}>{description}</ThemedText>}
      {action && (
        <View style={styles.action}>
          <ActionButton capped inline outlined testID="sectionAction" {...action} />
        </View>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  action: { alignItems: 'flex-start', marginTop: 8 },
  description: { fontSize: 13, lineHeight: 18 },
  note: { gap: 2, paddingHorizontal: GROUP.padding, paddingVertical: 12 },
  title: { fontSize: 17, lineHeight: 22 },
})
