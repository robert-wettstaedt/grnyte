import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui'
import { Animated, StyleSheet, useWindowDimensions, type ViewStyle } from 'react-native'
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context'
import { useIsHeld } from '../../accessory/held'
import { useAway } from '../../accessory/useAway'
import { Icon } from '../../icons/Icon'
import { useUnread } from '../../inbox/data/useUnread'
import { useBarHidden } from '../../map/place/places'
import { m } from '../../paraglide/messages'
import { BarInsetContext } from '../../shell/barInset'
import { useOwnName } from '../../shell/ownName'
import { ProfileIcon } from '../../shell/ProfileIcon'
import { TabItem } from '../../shell/TabItem'
import { barRoom, barShape, PILL_GAP, PILL_HEIGHT, TABS } from '../../shell/tabs'
import { useWindowSize } from '../../shell/useWindowSize'
import { useTheme } from '../../theme/useTheme'

const RAIL_WIDTH = 96

type BarStyle = { fill: string; insets: EdgeInsets; width: number }

/** The tab under a page opened by a link: without it, the router takes Feed. */
export const unstable_settings = { anchor: 'explore' }

/** One navigator and one tab list in both shapes, so a resize or fold keeps every tab's stack. A bare tab list pads the side insets itself. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on a phone
export default function TabsLayout() {
  const fill = useTheme().surface
  const { scale, width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const shape = barShape(useWindowSize())
  const bar = BARS[shape]
  const held = useIsHeld()
  // An open place or a page's toolbar takes its room: it leaves over the bottom edge, and comes back the same way.
  const hidden = useBarHidden() || (held && shape === 'pill')
  const away = useAway(hidden, PILL_HEIGHT + 2 * PILL_GAP + insets.bottom)
  const name = useOwnName()
  const unread = useUnread()

  return (
    <Tabs style={{ flex: 1, flexDirection: bar.direction }}>
      <BarInsetContext value={barRoom(hidden ? 'hidden' : shape, insets.bottom)}>
        <TabSlot style={{ flex: 1 }} />
      </BarInsetContext>
      <TabList asChild>
        <Animated.View
          importantForAccessibility={hidden ? 'no-hide-descendants' : 'auto'}
          pointerEvents={hidden ? 'none' : 'auto'}
          style={{ ...bar.style({ fill, insets, width }), ...away }}
        >
          {TABS.map((tab) => (
            <TabTrigger asChild href={tab.href} key={tab.name} name={tab.name}>
              {/* A new display density leaves some text at its old size; a new item is measured afresh. */}
              <TabItem
                icon={(look) =>
                  tab.name === 'profile' ? <ProfileIcon {...look} name={name} /> : <Icon {...look} name={tab.icon} />
                }
                key={scale}
                label={m[tab.label]()}
                shape={bar.item}
                unread={tab.name === 'feed' ? unread : undefined}
              />
            </TabTrigger>
          ))}
        </Animated.View>
      </TabList>
    </Tabs>
  )
}

function pillStyle({ fill, insets, width }: BarStyle): ViewStyle {
  const side = Math.max(16, (width - 420) / 2)
  return {
    ...styles.pill,
    backgroundColor: fill,
    bottom: insets.bottom + PILL_GAP,
    left: side,
    right: side,
  }
}

function railStyle({ fill, insets }: BarStyle): ViewStyle {
  return {
    ...styles.rail,
    backgroundColor: fill,
    paddingLeft: insets.left,
    paddingTop: insets.top + 44,
    width: RAIL_WIDTH + insets.left,
  }
}

/** The list follows the slot in the tree, so the rail's row is reversed to put it on the leading side. */
const BARS = {
  pill: { direction: 'column', item: 'pill', style: pillStyle },
  rail: { direction: 'row-reverse', item: 'rail', style: railStyle },
} as const

const styles = StyleSheet.create({
  pill: {
    alignItems: 'center',
    borderRadius: PILL_HEIGHT / 2,
    elevation: 6,
    flexDirection: 'row',
    height: PILL_HEIGHT,
    paddingHorizontal: 8,
    position: 'absolute',
  },
  rail: { alignItems: 'center', flexDirection: 'column', gap: 12, justifyContent: 'flex-start' },
})
