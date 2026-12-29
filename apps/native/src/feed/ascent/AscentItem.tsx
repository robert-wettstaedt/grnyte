import { useState, type ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { Opinion } from '../../ascents/logbook/Opinion'
import { opinionOf } from '../../ascents/logbook/spoken'
import { OpeningRow } from '../../ascents/row/opening/OpeningRow'
import { UNSPOKEN } from '../../ascents/row/opening/ToggleRow'
import { conditionsOf } from '../../ascents/row/spoken'
import { TypeBadge } from '../../ascents/row/TypeBadge'
import { Icon } from '../../icons/Icon'
import type { MediaFile } from '../../media/files'
import { useTheme } from '../../theme/useTheme'
import { BADGE } from '../../ui/group'
import type { RowPlace } from '../entry/RowsEntry'
import { ReactionBar } from '../reaction/ReactionBar'
import type { EntryRow } from '../rows/entity'
import { NameLine } from '../rows/NameLine'
import { photosOf, showsAdd } from '../rows/rules'
import { useNameLine } from '../rows/useNameLine'
import { spokenAscent } from './rules'

/** How an ascent is read and where it leads, the same for every ascent of an entry. */
export interface AscentReader {
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: (id: number) => string | undefined
  /** The reader's units: °F in place of °C. */
  imperial: boolean
  onMedia: (file: MediaFile) => void
  /** What the reader holds for an event from now on, or nothing. */
  onReact: (eventId: number, emoji: string | undefined) => void
  onRoute: (id: number) => void
  /** Draws the note: two lines as `preview`, else whole. */
  renderNote: (markdown: string, preview: boolean) => ReactNode
}

interface Props extends AscentReader, RowPlace {
  row: EntryRow
}

/** One ascent of an entry: how it went, the route, its stars and grade, and the note. A tap adds the climber's own take. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function AscentItem({
  first,
  gradeOf,
  imperial,
  last,
  onMedia,
  onReact,
  onRoute,
  renderNote,
  row,
  single,
}: Props) {
  const { muted, surface } = useTheme()
  const [expanded, setExpanded] = useState(false)
  const { ascent, bar, entity, note } = row
  const { height, large } = useNameLine(entity, gradeOf)
  const conditions = ascent && conditionsOf(ascent, imperial)
  const routeId = entity?.routeId
  const adds = showsAdd(row, expanded)
  return (
    <OpeningRow
      alone={single}
      centered={!large}
      end={!single && bar && <ReactionBar adds={adds} bar={bar} onReact={(emoji) => onReact(bar.eventId, emoji)} />}
      expanded={expanded}
      files={photosOf(row, single)}
      first={first}
      foot={
        ascent &&
        (opinionOf(ascent, gradeOf) || conditions) && <Opinion ascent={ascent} facts={conditions} gradeOf={gradeOf} />
      }
      ground={surface}
      head={
        <NameLine entity={entity} gradeOf={gradeOf} onPress={routeId == null ? undefined : () => onRoute(routeId)} />
      }
      label={spokenAscent(row, gradeOf, imperial)}
      last={last}
      leading={
        <View {...UNSPOKEN} style={[styles.badge, { height }]}>
          {entity?.ascentType == null ? (
            <Icon color={muted} name="trash" size={18} />
          ) : (
            <TypeBadge type={entity.ascentType} />
          )}
        </View>
      }
      leadingWidth={BADGE}
      more={!single && !adds && showsAdd(row, true)}
      note={note}
      onMedia={onMedia}
      onToggle={() => setExpanded((open) => !open)}
      renderNote={renderNote}
      testID={`feed-ascent-${row.ref.id}`}
    />
  )
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', width: BADGE },
})
