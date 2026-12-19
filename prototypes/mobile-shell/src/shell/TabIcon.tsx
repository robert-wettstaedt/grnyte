import { SymbolView } from 'expo-symbols';
import { Text, View, type ColorValue } from 'react-native';

import type { TabDef } from './tabs';

export function TabIcon({
  tab,
  color,
  avatar,
  focused,
}: {
  tab: TabDef;
  color: ColorValue;
  avatar: boolean;
  focused: boolean;
}) {
  if (tab.name === 'profile' && avatar) {
    return (
      <View
        style={{
          width: 26,
          height: 26,
          borderRadius: 13,
          backgroundColor: '#7c4dae',
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: focused ? 2 : 0,
          borderColor: color,
        }}>
        <Text style={{ color: 'white', fontSize: 12, fontWeight: '600' }}>AB</Text>
      </View>
    );
  }
  return (
    <SymbolView
      name={{ ios: tab.sf, android: tab.md, web: tab.md } as never}
      tintColor={color as string}
      size={24}
      weight={focused ? 'semibold' : 'regular'}
    />
  );
}
