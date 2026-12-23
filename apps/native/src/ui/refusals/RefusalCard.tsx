import type { Refusal } from '@grnyte/shared/queue/queue'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { refusalLines } from '../../sync/refusal'
import { MAX_TEXT_SCALE } from '../a11y/textScale'
import { TEXT_SIZE, ToastSurface, useToastColors } from '../toast/surface'
import { ToastAction } from '../toast/ToastAction'

/** One refused write: what was not saved and why, with the ways forward. */
export function RefusalCard({
  onDiscard,
  onDismiss,
  onShare,
  refusal,
}: {
  onDiscard: () => void
  onDismiss: () => void
  onShare: (text: string) => void
  refusal: Refusal
}) {
  const { text: color } = useToastColors()
  const { dependents, text, writes } = refusal
  const [title, ...lines] = refusalLines(refusal)
  return (
    <ToastSurface>
      <View style={styles.message}>
        <Icon color={color} name="alert-triangle" size={20} />
        <View style={styles.texts}>
          <Text maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.title, { color }]}>
            {title}
          </Text>
          {lines.map((line) => (
            <Text key={line} maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[styles.line, { color }]}>
              {line}
            </Text>
          ))}
        </View>
      </View>
      <View style={styles.actions}>
        {/* shortcut: the words go out through the share sheet, until Open and a Copy button bring them back (#1475). */}
        {text == null ? null : (
          <ToastAction label={m.share_share()} onPress={() => onShare(text)} testID="refusalShare" />
        )}
        {writes == null && dependents == null ? (
          <ToastAction label={m.queued_dismiss()} onPress={onDismiss} testID="refusalDismiss" />
        ) : (
          <ToastAction
            label={dependents == null ? m.queued_discard() : m.queued_discardCreate()}
            onPress={onDiscard}
            testID="refusalDiscard"
          />
        )}
      </View>
    </ToastSurface>
  )
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'flex-end', paddingHorizontal: 6 },
  line: { fontSize: TEXT_SIZE },
  message: { flexDirection: 'row', gap: 8, paddingHorizontal: 18, paddingTop: 14 },
  texts: { flex: 1, gap: 4 },
  title: { fontSize: TEXT_SIZE, fontWeight: '600' },
})
