import { useSyncExternalStore } from 'react'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { useAnnounce } from '../a11y/useAnnounce'
import { Slide } from '../motion/Slide'
import { usePresence } from '../motion/usePresence'
import type { createPill } from './pill'
import { announcementOf, StatusPill } from './StatusPill'

/** Draws what `pill` shows now, over the top of the safe area it is in. */
export function FloatingPill({
  focused,
  pill,
  room,
}: {
  focused: boolean
  pill: ReturnType<typeof createPill>
  /** What the screen draws above the pill, below the safe area. */
  room: number
}) {
  const items = useSyncExternalStore(pill.subscribe, pill.items)
  const { left, right, top } = useSafeAreaInsets()
  const { drop, present } = usePresence(items)
  // The other tabs' screens stay mounted, and a screen reader would hear their pills too.
  useAnnounce(focused && items[0] ? announcementOf(items[0].offer) : undefined)

  return present.map(({ item, leaving }) => (
    <View
      key={item.id}
      pointerEvents="box-none"
      style={[styles.pill, { paddingLeft: left + 16, paddingRight: right + 16, top: top + room + 8 }]}
    >
      <Slide from={-(top + room + 80)} id={item.id} leaving={leaving} onGone={drop}>
        <StatusPill offer={item.offer} />
      </Slide>
    </View>
  ))
}

const styles = StyleSheet.create({
  pill: { alignItems: 'center', left: 0, position: 'absolute', right: 0 },
})
