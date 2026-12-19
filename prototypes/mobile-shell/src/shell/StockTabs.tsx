import { NativeTabs } from 'expo-router/native-tabs';

import { useProbe } from './probe';
import { RouteAccessory } from './RouteAccessory';
import { useShellSettings } from './settings';
import { TABS } from './tabs';

/** Expo Router NativeTabs: Material BottomNavigationView on Android, UITabBar on iOS. */
export function StockTabs() {
  const { labels } = useShellSettings();
  const { accessory } = useProbe();
  return (
    <NativeTabs labelVisibilityMode={labels === 'labels' ? 'labeled' : 'unlabeled'} minimizeBehavior={accessory ? "onScrollDown" : "never"}>
      {accessory && (
        <NativeTabs.BottomAccessory>
          <RouteAccessory label={accessory} />
        </NativeTabs.BottomAccessory>
      )}
      {TABS.map((tab) => (
        <NativeTabs.Trigger key={tab.name} name={tab.name}>
          <NativeTabs.Trigger.Label>{tab.label}</NativeTabs.Trigger.Label>
          <NativeTabs.Trigger.Icon md={tab.md as never} sf={tab.sf as never} />
        </NativeTabs.Trigger>
      ))}
    </NativeTabs>
  );
}
