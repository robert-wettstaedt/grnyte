import { ICONS } from '@grnyte/shared/theme/icons'
import { NativeTabs } from 'expo-router/native-tabs'
import { useBarHidden } from '../../map/place/places'
import { m } from '../../paraglide/messages'
import { AVATARS } from '../../shell/avatars'
import { useOwnName } from '../../shell/ownName'
import { TABS } from '../../shell/tabs'
import { useTheme } from '../../theme/useTheme'

/** The tab under a page opened by a link: without it, the router takes Feed. */
export const unstable_settings = { anchor: 'explore' }

/** The iOS tabs. Android has its own file. */
export default function TabsLayout() {
  // A username starts with an ASCII letter or digit. Without one, or before it syncs, the tab keeps its symbol.
  const avatar = AVATARS[useOwnName()?.charAt(0).toLowerCase() ?? '']
  return (
    <NativeTabs hidden={useBarHidden()} minimizeBehavior="never" tintColor={useTheme().tint}>
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{m[tab.label]()}</NativeTabs.Trigger.Label>
          {tab.name === 'profile' && avatar ? (
            <NativeTabs.Trigger.Icon renderingMode="original" src={avatar} />
          ) : (
            <NativeTabs.Trigger.Icon sf={ICONS[tab.icon].sf} />
          )}
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  )
}
