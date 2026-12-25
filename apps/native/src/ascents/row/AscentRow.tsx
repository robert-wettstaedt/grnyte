import type { ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { Icon } from '../../icons/Icon'
import { LoadingText } from '../../loading/LoadingText'
import type { MediaFile } from '../../media/files'
import { m } from '../../paraglide/messages'
import { Avatar, ROW_AVATAR } from '../../profile/Avatar'
import { GradeTag } from '../../route/GradeTag'
import { Stars } from '../../route/Stars'
import { useTheme } from '../../theme/useTheme'
import { LARGE_TEXT } from '../../ui/a11y/textScale'
import { GROUP, groupRow, SEPARATOR, useGroupColors } from '../../ui/group'
import { useLayoutMotion } from '../../ui/motion/useLayoutMotion'
import type { Ascent } from '../ascent'
import type { AscentAction } from './actions'
import { RowActions } from './RowActions'
import { climberName, conditionsOf, dayOf, spokenRow, waitingOf } from './spoken'
import { Thumbs } from './Thumbs'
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
  gradeOf: (id: number) => string | undefined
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

// Where the row's text starts, beside the avatar.
const INDENT = ROW_AVATAR + 12
// What the row itself says is not read out a second time.
const UNSPOKEN = { accessibilityElementsHidden: true, importantForAccessibility: 'no-hide-descendants' } as const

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
  const { border, muted, selected, text } = useTheme()
  const grade = ascent.gradeFk == null ? undefined : gradeOf(ascent.gradeFk)
  const name = climberName(ascent)
  const facts = [conditionsOf(ascent, imperial), waitingOf(ascent)].filter(Boolean).join(' · ')
  const motion = useLayoutMotion()
  const { group } = useGroupColors()
  // Beside the date, a name would keep only a letter or two.
  const large = useWindowDimensions().fontScale > LARGE_TEXT
  const hasNote = ascent.notes !== ''
  return (
    // Its height moves with the rows below, or it would cut its content off at once.
    <Animated.View layout={motion.spring} style={[groupRow(first, last), { backgroundColor: group }]}>
      {highlight && (
        <Animated.View exiting={motion.fadeAway} style={[StyleSheet.absoluteFill, { backgroundColor: selected }]} />
      )}
      {/* Around everything, so a tap on a note or beside a photo counts too. Links and buttons inside keep their own. */}
      <Pressable
        accessible={false}
        android_ripple={{ color: selected }}
        focusable={false}
        // TalkBack would stop here first and read the note. What is inside stays reachable.
        importantForAccessibility="no"
        // Holding a note to copy from it is no tap: without this, letting go would close the row.
        onLongPress={() => undefined}
        onPress={onToggle}
        style={({ pressed }) => [styles.content, pressed && Platform.OS === 'ios' && { backgroundColor: selected }]}
        testID={`ascent-${ascent.id}`}
      >
        {/* The row as a screen reader and a keyboard know it. It lies behind, so no finger reaches it. */}
        <Pressable
          accessibilityHint={Platform.OS === 'ios' ? (expanded ? m.common_showLess() : m.common_showMore()) : undefined}
          accessibilityLabel={spokenRow(ascent, grade, now, imperial)}
          accessibilityRole="button"
          accessibilityState={{ expanded }}
          onAccessibilityTap={onToggle}
          onPress={onToggle}
          style={StyleSheet.absoluteFill}
        />
        <View style={[styles.head, (large || hasNote) && styles.top]}>
          {/* The name beside it leads to the same place. */}
          <Pressable {...UNSPOKEN} disabled={ascent.climber == null} focusable={false} onPress={onClimber}>
            <Avatar name={name} />
          </Pressable>
          <View style={styles.text}>
            <View style={[styles.line, large && styles.wrapped]}>
              <View style={[styles.name, name == null && styles.nameless, large && styles.wide]}>
                <Pressable
                  {...(ascent.climber == null ? UNSPOKEN : { accessibilityRole: 'link' })}
                  disabled={ascent.climber == null}
                  focusable={ascent.climber != null}
                  hitSlop={{ bottom: 13, left: 8, right: 8, top: 13 }}
                  onPress={onClimber}
                  style={({ pressed }) => [styles.link, { opacity: pressed ? 0.6 : 1 }]}
                >
                  {name == null ? (
                    <LoadingText style={styles.nameText} value={undefined} width={96} />
                  ) : (
                    <Text numberOfLines={large ? 2 : 1} style={[styles.nameText, { color: text }]}>
                      {name}
                    </Text>
                  )}
                </Pressable>
              </View>
              <View {...UNSPOKEN} style={styles.marks}>
                <TypeBadge type={ascent.type} />
                {ascent.pending && <Icon color={muted} name="cloud-off" size={16} />}
              </View>
              <Text {...UNSPOKEN} style={[styles.day, { color: muted }]}>
                {dayOf(ascent, now)}
              </Text>
            </View>
            {(grade != null || ascent.rating != null) && (
              <View {...UNSPOKEN} style={styles.line}>
                {ascent.gradeFk != null && grade != null && <GradeTag gradeId={ascent.gradeFk} label={grade} />}
                {ascent.rating != null && <Stars rating={ascent.rating} />}
              </View>
            )}
            {hasNote && renderNote(ascent.notes, !expanded)}
          </View>
        </View>
        {ascent.files.length > 0 && (
          <View style={styles.indent}>
            <Thumbs files={ascent.files} large={expanded} margin={GROUP.padding} onOpen={onMedia} />
          </View>
        )}
        {/* A row that is drawn for the first time stands still: only a tap moves it. */}
        <LayoutAnimationConfig skipEntering>
          {expanded && (facts !== '' || actions.length > 0) && (
            <Animated.View entering={motion.fadeIn} exiting={motion.fadeOut} style={[styles.indent, styles.foot]}>
              <Text {...UNSPOKEN} style={[styles.facts, { color: muted }]}>
                {facts}
              </Text>
              <RowActions actions={actions} onAction={onAction} />
            </Animated.View>
          )}
        </LayoutAnimationConfig>
      </Pressable>
      {/* Moves with the row's end, or it would cross the photos while the row closes. */}
      {SEPARATOR && !last && (
        <Animated.View layout={motion.spring} style={[SEPARATOR, styles.separator, { backgroundColor: border }]} />
      )}
    </Animated.View>
  )
}

const styles = StyleSheet.create({
  content: { gap: 8, paddingHorizontal: GROUP.padding, paddingVertical: 12 },
  day: { fontSize: 13, lineHeight: 18 },
  facts: { flexGrow: 1, flexShrink: 1, fontSize: 13, lineHeight: 18 },
  foot: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, minHeight: 32 },
  head: { alignItems: 'center', flexDirection: 'row', gap: 12 },
  indent: { marginLeft: INDENT },
  line: { alignItems: 'center', flexDirection: 'row', gap: 8 },
  link: { alignSelf: 'flex-start' },
  // Never narrower than its icons: a long name gives way instead.
  marks: { alignItems: 'center', flexDirection: 'row', flexGrow: 1, gap: 6 },
  name: { flexShrink: 1 },
  nameless: { width: 96 },
  nameText: { fontSize: 16, fontWeight: '600', lineHeight: 22 },
  separator: { left: GROUP.padding + INDENT },
  text: { flex: 1, gap: 4 },
  top: { alignItems: 'flex-start' },
  wide: { width: '100%' },
  wrapped: { flexWrap: 'wrap' },
})
