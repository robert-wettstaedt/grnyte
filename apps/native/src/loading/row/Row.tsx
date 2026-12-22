import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLoadingColors } from '../colors'
import { LoadingText } from '../LoadingText'
import { Placeholder } from '../Placeholder'

export type RowLead = 'avatar' | 'thumb'

type Props = {
  /** The line under the title, nothing while it loads. A row with `lines` 1 draws none. */
  detail?: null | string
  /** The shape that leads the row: a person's avatar or a thumbnail. */
  lead?: RowLead
  /** What fills the lead: a `LoadingImage` from the start, `null` for no picture. Left out, the lead is a placeholder. */
  leadContent?: ReactNode
  /** A title alone, or a title over a detail line. */
  lines?: 1 | 2
  /** Nothing while it loads. */
  title: null | string | undefined
}

/** One list row, loaded or loading: the same tree draws both, so a row is as tall as its placeholder. */
export function Row({ detail, lead, leadContent, lines = 2, title }: Props) {
  const colors = useLoadingColors()
  return (
    <View style={styles.row}>
      {lead != null && (
        <View style={[styles.lead, styles[lead]]}>
          {leadContent !== undefined ? (
            leadContent
          ) : (
            <Placeholder style={[StyleSheet.absoluteFill, { borderRadius: 0 }]} />
          )}
        </View>
      )}
      <View style={styles.text}>
        <LoadingText style={[ROW_TEXT.title, { color: colors.ink }]} value={title} width="66%" />
        {lines === 2 && <LoadingText style={[ROW_TEXT.detail, { color: colors.dim }]} value={detail} width="33%" />}
      </View>
    </View>
  )
}

/** The row's two text styles, for a line elsewhere that should read like a row's. */
export const ROW_TEXT = StyleSheet.create({
  detail: { fontSize: 13, lineHeight: 18 },
  title: { fontSize: 16, lineHeight: 22 },
})

const styles = StyleSheet.create({
  avatar: { borderRadius: 20, height: 40, width: 40 },
  lead: { overflow: 'hidden' },
  row: { alignItems: 'center', flexDirection: 'row', gap: 12, paddingVertical: 8 },
  text: { flex: 1, gap: 2 },
  thumb: { borderRadius: 12, height: 48, width: 48 },
})

/** About how tall a row is at a text scale, for counting how many fit a screen. */
export function rowHeight(lead: RowLead | undefined, lines: 1 | 2, fontScale: number): number {
  const text =
    (ROW_TEXT.title.lineHeight + (lines === 2 ? styles.text.gap + ROW_TEXT.detail.lineHeight : 0)) * fontScale
  return 2 * styles.row.paddingVertical + Math.max(text, lead == null ? 0 : styles[lead].height)
}
