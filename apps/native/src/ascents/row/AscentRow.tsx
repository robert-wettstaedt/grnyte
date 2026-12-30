import type { ReactNode } from 'react'
import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { LoadingText } from '../../loading/LoadingText'
import type { MediaFile } from '../../media/files'
import { Avatar, ROW_AVATAR } from '../../profile/Avatar'
import { GradeTag } from '../../route/GradeTag'
import { Stars } from '../../route/Stars'
import type { GradeOf } from '../../settings/useGradeOf'
import { useTheme } from '../../theme/useTheme'
import { LARGE_TEXT } from '../../ui/a11y/textScale'
import { useFirstLineInset, useGroupColors } from '../../ui/group'
import { LINK_ROOM, linkSlop } from '../../ui/press/linkRoom'
import { PressableButton } from '../../ui/press/PressableButton'
import { PressableRow } from '../../ui/press/PressableRow'
import type { Ascent } from '../ascent'
import type { AscentAction } from './actions'
import { OpeningRow } from './opening/OpeningRow'
import { UNSPOKEN } from './opening/ToggleRow'
import { RowActions } from './RowActions'
import { climberName, dayOf, factsOf, spokenRow } from './spoken'
import { TypeBadge } from './TypeBadge'

interface Props {
  /** What the reader may do with it, shown while open. */
  actions: AscentAction[]
  ascent: Ascent
  /** Open: the whole note, every photo, the conditions and the actions. */
  expanded: boolean
  /** The first of its group: round corners above. */
  first?: boolean
  /** A grade as it reads in the reader's scale, once the grades have arrived. */
  gradeOf: GradeOf
  /** The ground of the row a link led to. It fades when this turns off. */
  highlight?: boolean
  /** The reader's units: °F in place of °C. */
  imperial: boolean
  /** The last of its group: round corners and no line below. */
  last?: boolean
  /** The moment "2 days ago" counts from: the list's clock (`useNow`). */
  now: number
  onAction: (action: AscentAction) => void
  onClimber: () => void
  onMedia: (file: MediaFile) => void
  onToggle: () => void
  /** Draws the note: two lines as `preview`, else whole. The screen's reads names from the device. */
  renderNote: (markdown: string, preview: boolean) => ReactNode
}

/** One ascent: who, how it went, when, their grade and rating, their note and photos. A tap opens it in place. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function AscentRow({
  actions,
  ascent,
  expanded,
  first = false,
  gradeOf,
  highlight = false,
  imperial,
  last = false,
  now,
  onAction,
  onClimber,
  onMedia,
  onToggle,
  renderNote,
}: Props) {
  const { muted, text } = useTheme()
  const grade = ascent.gradeFk == null ? undefined : gradeOf(ascent.gradeFk)
  const name = climberName(ascent)
  const facts = factsOf(ascent, imperial)
  const { group } = useGroupColors()
  const marginTop = useFirstLineInset(ROW_AVATAR)
  // Beside the date, a name would keep only a letter or two.
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const hasNote = ascent.notes !== ''
  const second = grade != null || ascent.rating != null
  return (
    <OpeningRow
      centered={!second && !hasNote && !large}
      expanded={expanded}
      files={ascent.files}
      first={first}
      foot={
        (facts !== '' || actions.length > 0) && (
          <View style={styles.foot}>
            <Text {...UNSPOKEN} style={[styles.facts, { color: muted }]}>
              {facts}
            </Text>
            <RowActions actions={actions} onAction={onAction} />
          </View>
        )
      }
      ground={group}
      head={
        <View style={styles.text}>
          <View style={[styles.line, large && styles.wrapped]}>
            <View style={[styles.name, name == null && styles.nameless, large && styles.wide]}>
              <PressableRow
                {...(ascent.climber == null ? UNSPOKEN : { accessibilityRole: 'link' })}
                disabled={ascent.climber == null}
                focusable={ascent.climber != null}
                hitSlop={linkSlop(13, 8)}
                onPress={onClimber}
                style={[styles.link, LINK_ROOM]}
              >
                {name == null ? (
                  <LoadingText style={styles.nameText} value={undefined} width={96} />
                ) : (
                  <Text numberOfLines={large ? 2 : 1} style={[styles.nameText, { color: text }]}>
                    {name}
                  </Text>
                )}
              </PressableRow>
            </View>
            <View {...UNSPOKEN} style={styles.marks}>
              <TypeBadge type={ascent.type} />
              {ascent.pending && <Icon color={muted} name="cloud-off" size={16} />}
            </View>
            <Text {...UNSPOKEN} style={[styles.day, { color: muted }]}>
              {dayOf(ascent, now)}
            </Text>
          </View>
          {second && (
            <View {...UNSPOKEN} style={styles.line}>
              {ascent.gradeFk != null && grade != null && <GradeTag gradeId={ascent.gradeFk} label={grade} />}
              {ascent.rating != null && <Stars rating={ascent.rating} />}
            </View>
          )}
        </View>
      }
      highlight={highlight}
      label={spokenRow(ascent, grade, now, imperial)}
      last={last}
      leading={
        // The name beside it leads to the same place.
        <PressableButton
          {...UNSPOKEN}
          disabled={ascent.climber == null}
          focusable={false}
          onPress={onClimber}
          style={[styles.avatar, { marginTop }]}
        >
          <Avatar name={name} />
        </PressableButton>
      }
      leadingWidth={ROW_AVATAR}
      note={hasNote ? ascent.notes : undefined}
      onMedia={onMedia}
      onToggle={onToggle}
      renderNote={renderNote}
      testID={`ascent-${ascent.id}`}
    />
  )
}

const styles = StyleSheet.create({
  avatar: { borderRadius: ROW_AVATAR / 2 },
  day: { fontSize: 13, lineHeight: 18 },
  facts: { flexGrow: 1, flexShrink: 1, fontSize: 13, lineHeight: 18 },
  foot: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 4, minHeight: 32 },
  line: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  link: { alignSelf: 'flex-start' },
  // Never narrower than its icons: a long name gives way instead.
  marks: { alignItems: 'center', flexDirection: 'row', flexGrow: 1, gap: 6 },
  name: { flexShrink: 1 },
  nameless: { width: 96 },
  nameText: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
  text: { gap: 4 },
  wide: { width: '100%' },
  wrapped: { flexWrap: 'wrap' },
})
