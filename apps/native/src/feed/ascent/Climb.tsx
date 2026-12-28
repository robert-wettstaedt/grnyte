import type { EventReactionBar } from '@grnyte/shared/entities/feed/event/card/card'
import { useState, type ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { GAP, OpeningRow } from '../../ascents/row/opening/OpeningRow'
import { UNSPOKEN } from '../../ascents/row/opening/ToggleRow'
import { conditionsOf } from '../../ascents/row/spoken'
import { TypeBadge } from '../../ascents/row/TypeBadge'
import { Icon } from '../../icons/Icon'
import type { MediaFile } from '../../media/files'
import { m } from '../../paraglide/messages'
import { GradeTag } from '../../route/GradeTag'
import { Stars } from '../../route/Stars'
import { useTheme } from '../../theme/useTheme'
import { BADGE } from '../../ui/group'
import { ReactionBar } from '../reaction/ReactionBar'
import { NameLine } from '../rows/NameLine'
import { useNameLine } from '../rows/useNameLine'
import type { ClimbRow } from './entity'
import { photosOf, showsAdd, spokenClimb } from './rules'

/** How a climb is read and where it leads, the same for every climb of an entry. */
export interface ClimbReader {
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

interface Props extends ClimbReader {
  first: boolean
  last: boolean
  /** Reactions to other events about this climb, such as a photo of it that was logged on its own. */
  others: EventReactionBar[]
  row: ClimbRow
  /** The only climb of its entry: its photos and reactions stand outside of its row. */
  single: boolean
}

/** Where a climb's text starts, beside its badge. */
export const INDENT = BADGE + GAP

/** One climb of an entry: how it went, the route, its stars and grade, and the note. A tap adds the climber's own take. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function Climb({
  first,
  gradeOf,
  imperial,
  last,
  onMedia,
  onReact,
  onRoute,
  others,
  renderNote,
  row,
  single,
}: Props) {
  const { muted, surface } = useTheme()
  const [expanded, setExpanded] = useState(false)
  const { ascent, bar, entity, note } = row
  const { height, large } = useNameLine(entity, gradeOf)
  const conditions = ascent && conditionsOf(ascent, imperial)
  const gradeFk = ascent?.gradeFk
  const label = gradeFk == null ? undefined : gradeOf(gradeFk)
  const ownGrade = gradeFk != null && label != null && <GradeTag gradeId={gradeFk} label={label} />
  const ownStars = !!ascent?.rating && <Stars rating={ascent.rating} />
  const routeId = entity?.routeId
  const adds = showsAdd(row, expanded)
  return (
    <OpeningRow
      alone={single}
      centered={!large}
      end={
        !single && (
          <>
            {bar && <ReactionBar adds={adds} bar={bar} onReact={(emoji) => onReact(bar.eventId, emoji)} />}
            {others.map((other) => (
              <ReactionBar
                adds={false}
                bar={other}
                key={other.eventId}
                onReact={(emoji) => onReact(other.eventId, emoji)}
              />
            ))}
          </>
        )
      }
      expanded={expanded}
      files={photosOf(row, single)}
      first={first}
      foot={
        (ownGrade || ownStars || conditions) && (
          <View {...UNSPOKEN} style={[styles.line, styles.wrapped, styles.own]}>
            {(ownGrade || ownStars) && (
              <View style={[styles.line, styles.wrapped]}>
                <Text style={[styles.fact, { color: muted }]}>{m.events_ascentOpinion()}</Text>
                {ownGrade}
                {ownStars}
              </View>
            )}
            {conditions && <Text style={[styles.fact, { color: muted }]}>{conditions}</Text>}
          </View>
        )
      }
      ground={surface}
      head={
        <NameLine entity={entity} gradeOf={gradeOf} onPress={routeId == null ? undefined : () => onRoute(routeId)} />
      }
      label={spokenClimb(row, gradeOf, imperial)}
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
      testID={`climb-${row.ref.id}`}
    />
  )
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', justifyContent: 'center', width: BADGE },
  fact: { fontSize: 13, lineHeight: 18 },
  line: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: BADGE },
  own: { columnGap: 16 },
  // One line stays in the middle of its height.
  wrapped: { alignContent: 'center', flexWrap: 'wrap' },
})
