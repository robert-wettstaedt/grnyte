import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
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
import { LARGE_TEXT } from '../../ui/a11y/textScale'
import { ReactionBar } from '../reaction/ReactionBar'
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
  row: ClimbRow
  /** The only climb of its entry: its photos stand outside of its row. */
  single: boolean
}

export const BADGE = 24
/** Where a climb's text starts, beside its badge. */
export const INDENT = BADGE + GAP

/** One climb of an entry: how it went, the route, its stars and grade, and the note. A tap adds the climber's own take. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function Climb({ first, gradeOf, imperial, last, onMedia, onReact, onRoute, renderNote, row, single }: Props) {
  const { muted, surface, text } = useTheme()
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const [expanded, setExpanded] = useState(false)
  const { ascent, bar, entity, note } = row
  const tag = (id: number | undefined) => {
    const label = id == null ? undefined : gradeOf(id)
    return id != null && label != null && <GradeTag gradeId={id} label={label} />
  }
  const stars = (rating: number | undefined) => !!rating && <Stars rating={rating} />
  const conditions = ascent && conditionsOf(ascent, imperial)
  const ownGrade = tag(ascent?.gradeFk)
  const ownStars = stars(ascent?.rating)
  const routeId = entity?.routeId
  const adds = showsAdd(row, { expanded, single })
  return (
    <OpeningRow
      end={bar && <ReactionBar adds={adds} bar={bar} onReact={(emoji) => onReact(bar.eventId, emoji)} />}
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
        <View style={[styles.line, large && styles.wrapped]}>
          <Pressable
            {...(routeId == null ? UNSPOKEN : { accessibilityRole: 'link' })}
            disabled={routeId == null}
            focusable={routeId != null}
            hitSlop={{ bottom: 13, left: 8, right: 8, top: 13 }}
            onPress={() => routeId != null && onRoute(routeId)}
            style={({ pressed }) => [styles.link, large && styles.wide, { opacity: pressed ? 0.6 : 1 }]}
          >
            <Text numberOfLines={large ? 2 : 1} style={[styles.name, { color: entity?.name ? text : muted }]}>
              {entity == null ? m.common_ascent() : entity.name || m.common_unnamed()}
            </Text>
          </Pressable>
          <View {...UNSPOKEN} style={styles.marks}>
            {stars(entity?.rating)}
            {tag(entity?.gradeFk)}
          </View>
        </View>
      }
      label={spokenClimb(row, gradeOf, imperial)}
      last={last}
      leading={
        <View {...UNSPOKEN} style={styles.badge}>
          {entity?.ascentType == null ? (
            <Icon color={muted} name="trash" size={18} />
          ) : (
            <TypeBadge type={entity.ascentType} />
          )}
        </View>
      }
      leadingWidth={BADGE}
      more={!adds && showsAdd(row, { expanded: true, single })}
      note={note}
      onMedia={onMedia}
      onToggle={() => setExpanded((open) => !open)}
      renderNote={renderNote}
      testID={`climb-${row.ref.id}`}
    />
  )
}

const styles = StyleSheet.create({
  badge: { alignItems: 'center', height: BADGE, justifyContent: 'center', width: BADGE },
  fact: { fontSize: 13, lineHeight: 18 },
  line: { alignItems: 'center', flexDirection: 'row', gap: 8, minHeight: BADGE },
  link: { flexShrink: 1 },
  marks: { alignItems: 'center', flexDirection: 'row', flexGrow: 1, gap: 8, justifyContent: 'flex-end' },
  name: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
  own: { columnGap: 16 },
  wide: { width: '100%' },
  // One line stays in the middle of its height.
  wrapped: { alignContent: 'center', flexWrap: 'wrap' },
})
