import { FlashList } from '@shopify/flash-list';
import { Stack } from 'expo-router';
import { Text } from 'react-native';

import { RouteRow } from '@/shell/listProbe/RouteRow';
import { Controls, InlineControls } from '@/shell/routesProbe/Controls';
import { useRoutesState } from '@/shell/routesProbe/state';

export default function RoutesProbe() {
  const s = useRoutesState();
  return (
    <>
      <Stack.Screen options={{ title: 'All routes' }} />
      <Controls s={s} />
      <FlashList
        nestedScrollEnabled
        contentInsetAdjustmentBehavior="automatic"
        keyboardDismissMode="on-drag"
        data={s.rows}
        keyExtractor={(r) => r.id}
        ListHeaderComponent={<><InlineControls s={s} /><Text style={{ paddingHorizontal: 16, color: '#888' }}>{s.rows.length} of {s.total}</Text></>}
        renderItem={({ item }) => <RouteRow route={item} svg />}
      />
    </>
  );
}
