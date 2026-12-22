import en from '@grnyte/shared/messages/en'
import { NativeTabs } from 'expo-router/native-tabs'
import { TABS } from '../../shell/tabs'

/** A stand-in so that iOS runs: #1267 builds the iOS tabs. Android has its own file. */
export default function TabsLayout() {
  return (
    <NativeTabs>
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{en[tab.label]}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon sf={tab.sf} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  )
}
