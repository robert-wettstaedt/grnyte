import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { ARROW } from '../../../ascents/row/opening/Arrow'
import { ROW_AVATAR } from '../../../profile/Avatar'
import { useTheme } from '../../../theme/useTheme'
import { GROUP, useFirstLine, useFirstLineInset } from '../../../ui/group'
import { LINK_ROOM } from '../../../ui/press/linkRoom'
import { PressableRow } from '../../../ui/press/PressableRow'
import { Sentence } from './Sentence'
import type { SentencePart } from './words'

interface Props {
  /** Leaves room at the end of its first line for the arrow that closes it (`EditEntry`). */
  closes?: boolean
  /** The gray line below the sentence. */
  detail: string
  /** The picture at the start, as high as `ROW_AVATAR`. */
  lead: ReactNode
  /** Stands at the end of the first line and keeps its room. */
  mark?: ReactNode
  /** With it the sentence and the line below are a link. */
  onOpen?: () => void
  parts: SentencePart[]
  /** Both lines as a screen reader says them. */
  spoken: string
}

/** A picture, and beside it who did what and when: the head of a feed entry and of an inbox row. */
export function EntryHead({ closes = false, detail, lead, mark, onOpen, parts, spoken }: Props) {
  const { muted } = useTheme()
  const marginTop = useFirstLineInset(ROW_AVATAR)
  const height = useFirstLine()
  const words = (
    <>
      <Sentence parts={parts} />
      <Text style={[styles.detail, { color: muted }]}>{detail}</Text>
    </>
  )
  return (
    <View style={[styles.head, closes && styles.room]}>
      {/* Beside large text it stands in the middle of the first line. */}
      <View style={[styles.lead, { marginTop }]}>{lead}</View>
      {onOpen == null ? (
        <View accessibilityLabel={spoken} accessible style={styles.text}>
          {words}
        </View>
      ) : (
        <PressableRow
          accessibilityLabel={spoken}
          accessibilityRole="link"
          onPress={onOpen}
          style={[styles.text, LINK_ROOM]}
          testID="entryLink"
        >
          {words}
        </PressableRow>
      )}
      {mark != null && <View style={[styles.mark, { height }]}>{mark}</View>}
    </View>
  )
}

/** Above and below the words of an entry. */
export const ENTRY_SPACE = 12
/** The arrow and the gap before it. */
export const CLOSE_ROOM = ARROW + 12

const styles = StyleSheet.create({
  detail: { fontSize: 13, lineHeight: 18 },
  head: { flexDirection: 'row', gap: 12, paddingHorizontal: GROUP.padding, paddingVertical: ENTRY_SPACE },
  lead: { alignSelf: 'flex-start' },
  mark: { justifyContent: 'center' },
  room: { paddingRight: GROUP.padding + CLOSE_ROOM },
  text: { flex: 1, gap: 2 },
})
