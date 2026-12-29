import type { CardLine } from '@grnyte/shared/entities/feed/event/card/line'
import type { ChangeTopo } from '@grnyte/shared/entities/feed/event/change/change'
import type { MarkdownReference } from '@grnyte/shared/markdown/remark-references'
import { StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { useTheme } from '../../theme/useTheme'
import { GROUP, groupRow, SEPARATOR } from '../../ui/group'
import { changeOf } from './changed'
import { ChangeValue } from './ChangeValue'
import { ChangedMap } from './location/ChangedMap'
import { ChangedText } from './text/ChangedText'
import { spokenText, textOf } from './text/runs'
import { ChangedTopo } from './topo/ChangedTopo'
import { labelOf, spokenChange, valuesOf, type ChangeReader } from './values'

interface Props {
  edited: CardLine
  first: boolean
  ground: string
  last: boolean
  line: string
  reader: ChangeReader
  references?: readonly MarkdownReference[]
  topos?: ReadonlyMap<number, ChangeTopo>
}

/** What one edit changed: the label, and at the end the old and the new value. They go below it where they do not fit,
 *  as a text always does. A position has its map below, a topo its photo. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function ChangeRow({ edited, first, ground, last, line, reader, references = [], topos }: Props) {
  const { muted, text } = useTheme()
  const change = changeOf(edited, topos)
  const label = labelOf(change)
  const shown = change.kind === 'prose' ? textOf(change, references) : undefined
  const values = change.kind === 'prose' ? {} : valuesOf(change, reader)
  const { after, before } = values
  const spoken = shown ? spokenText(label, shown) : spokenChange(label, values)
  // iOS cannot reach a link inside of one element, so there the label says all of it, and the link is one more.
  const linked = after?.kind === 'link' || before?.kind === 'link'
  return (
    <View
      accessibilityLabel={linked ? undefined : spoken}
      accessible={!linked}
      style={[groupRow(first, last), styles.row, { backgroundColor: ground }]}
    >
      <Text accessibilityLabel={linked ? spoken : undefined} style={[styles.label, { color: text }]}>
        {label}
      </Text>
      {shown ? (
        <ChangedText shown={shown} />
      ) : (
        <View style={[styles.values, after?.kind === 'link' && before?.kind === 'link' && styles.links]}>
          {before && <ChangeValue old part={before} />}
          <View style={styles.side}>
            {before && <Icon color={muted} name="arrow-right" size={14} />}
            {after && <ChangeValue part={after} />}
          </View>
        </View>
      )}
      {change.kind === 'location' && change.points.length > 0 && <ChangedMap points={change.points} />}
      {change.kind === 'topo' && change.image && <ChangedTopo lines={change.lines} photo={change.image} />}
      {SEPARATOR && !last && <View style={[SEPARATOR, { backgroundColor: line, left: GROUP.padding }]} />}
    </View>
  )
}

const styles = StyleSheet.create({
  label: { fontSize: 17, lineHeight: 22 },
  // One below the other, what takes a touch around each ends where the next begins.
  links: { rowGap: 22 },
  row: {
    alignItems: 'center',
    columnGap: 16,
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    minHeight: 48,
    paddingHorizontal: GROUP.padding,
    paddingVertical: 12,
    rowGap: 4,
  },
  // The arrow stays with the new value where both do not fit on one line.
  side: { alignItems: 'center', flexDirection: 'row', flexShrink: 1, gap: 8 },
  values: { alignItems: 'center', columnGap: 8, flexDirection: 'row', flexShrink: 1, flexWrap: 'wrap', rowGap: 4 },
})
