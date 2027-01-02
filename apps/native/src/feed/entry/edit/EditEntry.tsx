import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { useEffect, useState, type ReactNode } from 'react'
import { Platform, Pressable, StyleSheet } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { Arrow } from '../../../ascents/row/opening/Arrow'
import { UNSPOKEN } from '../../../ascents/row/opening/ToggleRow'
import { m } from '../../../paraglide/messages'
import { GROUP, useFirstLine } from '../../../ui/group'
import { SWAP, useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { PressGround } from '../../../ui/press/PressGround'
import { useButtonPress } from '../../../ui/press/useButtonPress'
import { ROUND, usePressEffect } from '../../../ui/press/usePressEffect'
import { EntryCard } from '../../card/EntryCard'
import type { FeedEntity } from '../../rows/entity'
import { ENTRY_SPACE } from '../sentence/EntryHead'
import { detailOf, sentenceOf, spokenEntry } from '../sentence/words'
import { EditLine } from './EditLine'
import { isQuiet } from './rules'

interface Props {
  /** Draws the whole entry. `closes`: it leaves room for the arrow. */
  children: (closes: boolean) => ReactNode
  now: number
  view: EventCardView<FeedEntity>
}

/**
 * What stands around every entry of the feed. A card, or for an edit nobody reacted to one line that opens into it.
 * Around every one, because a reaction must not draw the entry anew while its bubble is open.
 */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rule has a test, its states have stories
export function EditEntry({ children, now, view }: Props) {
  const { spring } = useLayoutMotion()
  const height = useFirstLine() + 2 * ENTRY_SPACE
  const { light, press } = usePressEffect()
  const corner = useButtonPress({ ripple: { ...ROUND, radius: 24 } })
  const quiet = isQuiet(view)
  // Nothing shrinks by itself: what was once whole stays so, and what was once quiet keeps the arrow's room.
  const [opened, setOpened] = useState(!quiet)
  const [closes, setCloses] = useState(quiet)
  if (!quiet && !opened) setOpened(true)
  if (quiet && !closes) setCloses(true)
  // A reaction can take both areas away from under the finger, and their `onPressOut` with them.
  useEffect(() => {
    if (quiet) return
    light.set(0)
    corner.light.set(0)
    corner.small.set(0)
  }, [corner.light, corner.small, light, quiet])
  const toggle = () => setOpened(!opened)
  return (
    // A whole entry that goes, goes at once, or its parts would lie over what moves up. Around one view only: with
    // several, the library skips the fade of each that goes.
    <LayoutAnimationConfig skipExiting>
      <EntryCard quiet={!opened}>
        {quiet && <PressGround layout={spring} light={light} />}
        <LayoutAnimationConfig skipEntering>
          {/* What a screen reader and a keyboard know of it, for both. Its size puts it before what it opened:
            TalkBack takes the larger one first, iOS the one whose middle is higher. */}
          {quiet && (
            <Pressable
              accessibilityHint={Platform.OS === 'ios' && !opened ? m.common_showMore() : undefined}
              accessibilityLabel={opened ? m.common_showLess() : spokenEntry(sentenceOf(view), detailOf(view, now))}
              accessibilityRole="button"
              accessibilityState={{ expanded: opened }}
              onAccessibilityTap={toggle}
              onPress={toggle}
              style={opened && Platform.OS === 'ios' ? [styles.head, { height }] : StyleSheet.absoluteFill}
            />
          )}
          <Animated.View {...SWAP} key={String(opened)}>
            {opened ? children(closes) : <EditLine now={now} view={view} />}
          </Animated.View>
          {quiet && (
            <Animated.View {...SWAP} pointerEvents="box-none" style={StyleSheet.absoluteFill}>
              {/* For fingers: as a line all of it, opened only the arrow. Both stay, or their ripple would go at once. */}
              <Pressable
                {...UNSPOKEN}
                {...press}
                focusable={false}
                onPress={toggle}
                pointerEvents={opened ? 'none' : 'auto'}
                style={StyleSheet.absoluteFill}
                testID={opened ? undefined : 'editToggle'}
              />
              <Pressable
                {...UNSPOKEN}
                {...corner.press}
                focusable={false}
                onPress={toggle}
                pointerEvents={opened ? 'auto' : 'none'}
                style={[styles.corner, { height }]}
                testID={opened ? 'editToggle' : undefined}
              />
              <Animated.View pointerEvents="none" style={[styles.arrow, corner.look]}>
                <Arrow expanded={opened} shown />
              </Animated.View>
            </Animated.View>
          )}
        </LayoutAnimationConfig>
      </EntryCard>
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  arrow: { position: 'absolute', right: GROUP.padding, top: ENTRY_SPACE },
  corner: { position: 'absolute', right: 0, top: 0, width: 48 },
  head: { left: 0, position: 'absolute', right: 0, top: 0 },
})
