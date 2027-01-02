import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { NameLine } from '../../feed/rows/NameLine'
import { useNameLine } from '../../feed/rows/useNameLine'
import type { MediaFile } from '../../media/files'
import type { GradeOf } from '../../settings/useGradeOf'
import { BADGE, useGroupColors } from '../../ui/group'
import type { AscentAction } from '../row/actions'
import { OpeningRow } from '../row/opening/OpeningRow'
import { UNSPOKEN } from '../row/opening/ToggleRow'
import { RowActions } from '../row/RowActions'
import { factsOf } from '../row/spoken'
import { TypeBadge } from '../row/TypeBadge'
import type { LogbookAscent } from './ascent'
import { Opinion } from './Opinion'
import { opinionOf, spokenLogbook } from './spoken'

/** What a row shows and does, except for its place and whether it is open. */
export type RowContent = Omit<Props, 'expanded' | 'first' | 'last' | 'onToggle'>

interface Props {
  /** What the reader may do with it, shown while open. */
  actions: AscentAction[]
  ascent: LogbookAscent
  /** Open: the whole note, every photo, the climber's opinion, the conditions and the actions. */
  expanded: boolean
  /** The first of its group: round corners above. */
  first?: boolean
  gradeOf: GradeOf
  /** The reader's units: °F in place of °C. */
  imperial: boolean
  /** The last of its group: round corners and no line below. */
  last?: boolean
  onAction: (action: AscentAction) => void
  onMedia: (file: MediaFile) => void
  onRoute: () => void
  onToggle: () => void
  /** Draws the note: two lines as `preview`, else whole. The screen's reads names from the device. */
  renderNote: (markdown: string, preview: boolean) => ReactNode
}

/** One ascent in a list of one climber's own: the route, where it lies and how it went. A tap opens it in place. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function LogbookRow({
  actions,
  ascent,
  expanded,
  first = false,
  gradeOf,
  imperial,
  last = false,
  onAction,
  onMedia,
  onRoute,
  onToggle,
  renderNote,
}: Props) {
  const { group } = useGroupColors()
  const { route } = ascent
  const named = { ...route, routeId: route.id }
  const line = useNameLine(named, gradeOf)
  const place = route.places.join(', ')
  const facts = factsOf(ascent, imperial)
  const says = opinionOf(ascent, gradeOf) != null || facts !== ''
  return (
    <OpeningRow
      centered={!line.large && place === ''}
      expanded={expanded}
      files={ascent.files}
      first={first}
      foot={
        (says || actions.length > 0) && (
          <View style={styles.foot}>
            {says && <Opinion ascent={ascent} facts={facts} gradeOf={gradeOf} />}
            <RowActions actions={actions} onAction={onAction} />
          </View>
        )
      }
      ground={group}
      head={<NameLine detail={place} entity={named} gradeOf={gradeOf} onPress={onRoute} waiting={ascent.pending} />}
      label={spokenLogbook(ascent, gradeOf, imperial)}
      last={last}
      leading={
        // Beside the name: without a place below it, that one stands in the middle of the grade and the stars.
        <View {...UNSPOKEN} style={[styles.badge, { height: place === '' ? line.height : line.first }]}>
          <TypeBadge type={ascent.type} />
        </View>
      }
      leadingWidth={BADGE}
      note={ascent.notes === '' ? undefined : ascent.notes}
      onMedia={onMedia}
      onToggle={onToggle}
      renderNote={renderNote}
      testID={`logbook-${ascent.id}`}
    />
  )
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', width: BADGE },
  foot: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4 },
})
