import type { EventCardView } from '@grnyte/shared/entities/feed/event/card/card'
import { useEffect, useState, type ReactNode } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { Arrow } from '../../../ascents/row/opening/Arrow'
import { UNSPOKEN } from '../../../ascents/row/opening/ToggleRow'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import { GROUP, SEPARATOR, useFirstLine } from '../../../ui/group'
import { SWAP, useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { PressGround } from '../../../ui/press/PressGround'
import { usePressEffect } from '../../../ui/press/usePressEffect'
import type { FeedEntity } from '../../rows/entity'
import { ENTRY_SPACE } from '../FeedEntry'
import { detailOf, sentenceOf, spokenEntry } from '../sentence/words'
import { EditLine } from './EditLine'
import { isQuiet } from './rules'

interface Props {
  /** Draws the whole entry. `closes`: it leaves room for the arrow. */
  children: (closes: boolean) => ReactNode
  /** The last of its list: no line below it. */
  last?: boolean
  now: number
  view: EventCardView<FeedEntity>
}

/**
 * What stands around every entry of the feed. An edit nobody reacted to is one line that opens into the entry.
 * Around every one, because a reaction must not draw the entry anew while its bubble is open.
 */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rule has a test, its states have stories
export function EditEntry({ children, last = false, now, view }: Props) {
  const { border, muted } = useTheme()
  const { spring } = useLayoutMotion()
  const height = useFirstLine() + 2 * ENTRY_SPACE
  const { light, press } = usePressEffect()
  const [pressed, setPressed] = useState(false)
  const quiet = isQuiet(view)
  // Nothing shrinks by itself: what was once whole stays so, and what was once quiet keeps the arrow's room.
  const [opened, setOpened] = useState(!quiet)
  const [closes, setCloses] = useState(quiet)
  if (!quiet && !opened) setOpened(true)
  if (quiet && !closes) setCloses(true)
  // A reaction can take the area away from under the finger, and its `onPressOut` with it.
  if (!quiet && pressed) setPressed(false)
  useEffect(() => {
    if (!quiet) light.set(0)
  }, [light, quiet])
  const toggle = () => {
    setOpened(!opened)
    // The arrow's area goes, and its `onPressOut` with it.
    setPressed(false)
  }
  return (
    // A whole entry that goes, goes at once, or its parts would lie over what moves up. Around one view only: with
    // several, the library skips the fade of each that goes.
    <LayoutAnimationConfig skipExiting>
      <Animated.View layout={spring} style={styles.entry}>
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
              {/* For fingers: as a line all of it, opened only the arrow. The line stays, or its ripple would go at once. */}
              <Pressable
                {...UNSPOKEN}
                {...press}
                focusable={false}
                onPress={toggle}
                pointerEvents={opened ? 'none' : 'auto'}
                style={StyleSheet.absoluteFill}
                testID={opened ? undefined : 'editToggle'}
              />
              {opened && (
                <Pressable
                  {...UNSPOKEN}
                  android_ripple={{ alpha: 0.1, borderless: true, color: muted, radius: 24 }}
                  focusable={false}
                  onPress={toggle}
                  onPressIn={() => setPressed(true)}
                  onPressOut={() => setPressed(false)}
                  style={[styles.corner, { height }]}
                  testID="editToggle"
                />
              )}
              <View pointerEvents="none" style={[styles.arrow, pressed && Platform.OS === 'ios' && styles.dimmed]}>
                <Arrow expanded={opened} shown />
              </View>
            </Animated.View>
          )}
        </LayoutAnimationConfig>
        {SEPARATOR && !last && (
          <Animated.View layout={spring} style={[SEPARATOR, styles.separator, { backgroundColor: border }]} />
        )}
      </Animated.View>
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  arrow: { position: 'absolute', right: GROUP.margin, top: ENTRY_SPACE },
  corner: { position: 'absolute', right: 0, top: 0, width: 48 },
  dimmed: { opacity: 0.6 },
  // Or an entry that opens would lie over the next ones until they have moved.
  entry: { overflow: 'hidden' },
  head: { left: 0, position: 'absolute', right: 0, top: 0 },
  separator: { left: 0, right: 0 },
})
