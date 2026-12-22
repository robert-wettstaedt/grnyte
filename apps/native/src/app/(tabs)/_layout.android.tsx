import en from '@grnyte/shared/messages/en'
import { usePathname } from 'expo-router'
import { TabList, Tabs, TabSlot, TabTrigger } from 'expo-router/ui'
import { StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native'
import { useSafeAreaInsets, type EdgeInsets } from 'react-native-safe-area-context'
import { Icon } from '../../icons/Icon'
import { BarInsetContext } from '../../shell/barInset'
import { useOwnName } from '../../shell/ownName'
import { ProfileIcon } from '../../shell/ProfileIcon'
import { TabItem } from '../../shell/TabItem'
import { barShape, TABS } from '../../shell/tabs'
import { useTheme } from '../../theme/useTheme'

const PILL_HEIGHT = 64
const PILL_GAP = 12
const RAIL_WIDTH = 96

type BarStyle = { fill: string; hidden: boolean; insets: EdgeInsets; width: number }

/** One navigator and one tab list in both shapes, so a resize or fold keeps every tab's stack. A bare tab list pads the side insets itself. */
export default function TabsLayout() {
  const fill = useTheme().surface
  const { height, width } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const shape = barShape({ height, pathname: usePathname(), width })
  const bar = BARS[shape === 'rail' ? 'rail' : 'pill']
  const name = useOwnName()

  return (
    <Tabs style={{ flex: 1, flexDirection: bar.direction }}>
      <BarInsetContext value={insets.bottom + (shape === 'pill' ? PILL_GAP + PILL_HEIGHT + PILL_GAP : 0)}>
        <TabSlot style={{ flex: 1 }} />
      </BarInsetContext>
      <TabList asChild>
        <View style={bar.style({ fill, hidden: shape === 'hidden', insets, width })}>
          {TABS.map((tab) => (
            <TabTrigger asChild href={tab.href} key={tab.name} name={tab.name}>
              <TabItem
                icon={(color) =>
                  tab.name === 'profile' ? (
                    <ProfileIcon color={color} name={name} />
                  ) : (
                    <Icon color={color} name={tab.icon} />
                  )
                }
                label={en[tab.label]}
                shape={bar.item}
              />
            </TabTrigger>
          ))}
        </View>
      </TabList>
    </Tabs>
  )
}

function pillStyle({ fill, hidden, insets, width }: BarStyle): ViewStyle {
  const side = Math.max(16, (width - 420) / 2)
  return {
    ...styles.pill,
    backgroundColor: fill,
    bottom: insets.bottom + PILL_GAP,
    display: hidden ? 'none' : 'flex',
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
