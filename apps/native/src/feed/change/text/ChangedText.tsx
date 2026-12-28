import type { ProseSegment } from '@grnyte/shared/entities/feed/event/change/change'
import { StyleSheet, Text, View } from 'react-native'
import { UNSPOKEN } from '../../../ascents/row/opening/ToggleRow'
import { Icon } from '../../../icons/Icon'
import { m } from '../../../paraglide/messages'
import { tintWash } from '../../../theme/roles'
import { useTheme } from '../../../theme/useTheme'
import { runsOf, type TextChange } from './runs'

/** A changed text, as wide as its row: what went struck through, what came on a ground. The row says it. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function ChangedText({ change }: { change: TextChange }) {
  const { muted, text, tint } = useTheme()
  const { after, before } = change
  const look = {
    added: { backgroundColor: tintWash(tint) },
    removed: { color: muted, textDecorationLine: 'line-through' },
    same: undefined,
  } as const
  const runs = runsOf(change)
  const paragraph = (shown: ProseSegment[]) => (
    <Text style={[styles.text, { color: text }]}>
      {shown.map(({ kind, value }, index) => (
        <Text key={index} style={look[kind]}>
          {value}
        </Text>
      ))}
    </Text>
  )
  const arrow = <Icon color={muted} name="arrow-right" size={14} />
  const unset = <Text style={[styles.text, { color: muted }]}>{m.events_valueNotSet()}</Text>
  return (
    <View {...UNSPOKEN} style={styles.box}>
      {runs != null ? (
        paragraph(runs)
      ) : (
        <>
          {before ? (
            paragraph([{ kind: 'removed', value: before }])
          ) : (
            <View style={styles.unset}>
              {unset}
              {arrow}
            </View>
          )}
          {after ? (
            paragraph([{ kind: 'same', value: after }])
          ) : (
            <View style={styles.unset}>
              {arrow}
              {unset}
            </View>
          )}
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  box: { rowGap: 4, width: '100%' },
  text: { fontSize: 16, lineHeight: 22 },
  unset: { alignItems: 'center', flexDirection: 'row', gap: 8 },
})
