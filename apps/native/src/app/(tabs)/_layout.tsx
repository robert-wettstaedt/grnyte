import en from '@grnyte/shared/messages/en'
import { ICONS } from '@grnyte/shared/theme/icons'
import { NativeTabs } from 'expo-router/native-tabs'
import { AVATARS } from '../../shell/avatars'
import { useOwnName } from '../../shell/ownName'
import { TABS } from '../../shell/tabs'

/** The iOS tabs. Android has its own file. */
export default function TabsLayout() {
  // A username starts with an ASCII letter or digit. Without one, or before it syncs, the tab keeps its symbol.
  const avatar = AVATARS[useOwnName()?.charAt(0).toLowerCase() ?? '']
  return (
    <NativeTabs minimizeBehavior="never">
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{en[tab.label]}</NativeTabs.Trigger.Label>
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
