import { ICONS } from '@grnyte/shared/theme/icons'
import { NativeTabs } from 'expo-router/native-tabs'
import { useIsHeld } from '../../accessory/held'
import { withUnread } from '../../inbox/way/count'
import { useFeedDot } from '../../inbox/way/useFeedDot'
import { useBarHidden } from '../../map/place/places'
import { m } from '../../paraglide/messages'
import { AVATARS } from '../../shell/avatars'
import { useOwnName } from '../../shell/ownName'
import { TABS } from '../../shell/tabs'
import { TabAccessory } from '../../siblings/TabAccessory'
import { useTheme } from '../../theme/useTheme'

/** The tab under a page opened by a link: without it, the router takes Feed. */
export const unstable_settings = { anchor: 'explore' }

/** The iOS tabs. Android has its own file. */
export default function TabsLayout() {
  // A username starts with an ASCII letter or digit. Without one, or before it syncs, the tab keeps its symbol.
  const avatar = AVATARS[useOwnName()?.charAt(0).toLowerCase() ?? '']
  const attached = useIsHeld()
  const hidden = useBarHidden()
  const unread = useFeedDot()
  const counts: Partial<Record<string, number>> = { feed: unread }
  return (
    <NativeTabs
      // A form opened from a page would else take the page's bar away with it.
      hidden={hidden && !attached}
      minimizeBehavior={attached ? 'onScrollDown' : 'never'}
      tintColor={useTheme().tint}
      // Hidden, not unmounted: its content would go before its glass.
      unstable_nativeProps={{ ios: { bottomAccessoryHidden: !attached } }}
    >
      <NativeTabs.BottomAccessory>
        <TabAccessory />
      </NativeTabs.BottomAccessory>
      {TABS.map((tab) => (
        <NativeTabs.Trigger
          accessibilityLabel={withUnread(m[tab.label](), counts[tab.name])}
          key={tab.name}
          name={tab.name}
        >
          <NativeTabs.Trigger.Label>{m[tab.label]()}</NativeTabs.Trigger.Label>
          {tab.name === 'feed' && <NativeTabs.Trigger.Badge hidden={!unread} />}
          {tab.name === 'profile' && avatar ? (
            <NativeTabs.Trigger.Icon renderingMode="original" src={avatar} />
          ) : (
            <NativeTabs.Trigger.Icon sf={{ default: ICONS[tab.icon].sf, selected: `${ICONS[tab.icon].sf}.fill` }} />
          )}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  )
}
