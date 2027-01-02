import { StyleSheet } from 'react-native'
import Animated from 'react-native-reanimated'
import { EntryCard } from '../../feed/card/EntryCard'
import { EntryHead } from '../../feed/entry/sentence/EntryHead'
import { useReducedMotion } from '../../loading/reducedMotion'
import type { GradeOf } from '../../settings/useGradeOf'
import { mixed } from '../../theme/roles'
import { useTheme } from '../../theme/useTheme'
import { useCardColors } from '../../ui/group'
import { FADE } from '../../ui/motion/useLayoutMotion'
import { InboxAbout } from './InboxAbout'
import { InboxLead } from './InboxLead'
import { inboxDetail, inboxParts, inboxSpoken, type InboxRowView } from './words'

interface Props {
  gradeOf: GradeOf
  /** The time the list read once (`useNow`). */
  now: number
  /** Opens the thing the row is about. */
  onAbout: () => void
  /** Opens what the notification leads to. With it the sentence and the line below are a link. */
  onOpen?: () => void
  view: InboxRowView
}

/** One notification in a card: who did what and when, and below a line the thing it is about. An unread one has a
 *  tinted ground and a dot, and says so first. Both fade when it turns read. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function InboxRow({ gradeOf, now, onAbout, onOpen, view }: Props) {
  const { tint } = useTheme()
  const { card } = useCardColors()
  const still = useReducedMotion()
  const parts = inboxParts(view)
  const detail = inboxDetail(view, now)
  return (
    <EntryCard ground={view.unread ? mixed(card, tint, UNREAD_WASH) : undefined}>
      <EntryHead
        detail={detail}
        lead={<InboxLead lead={view.lead} />}
        // It keeps its room once read, or the sentence would wrap anew.
        mark={
          <Animated.View
            style={[
              styles.dot,
              { backgroundColor: tint, opacity: view.unread ? 1 : 0 },
              { transitionDuration: still ? 0 : FADE, transitionProperty: 'opacity' },
            ]}
          />
        }
        onOpen={onOpen}
        parts={parts}
        spoken={inboxSpoken(view, parts, detail)}
      />
      {view.about && <InboxAbout about={view.about} gradeOf={gradeOf} onOpen={onAbout} />}
    </EntryCard>
  )
}

/** The tint's share of an unread card's ground: the gray line keeps its contrast to within a tenth. */
const UNREAD_WASH = 0.1

const styles = StyleSheet.create({ dot: { borderRadius: 5, height: 10, width: 10 } })
