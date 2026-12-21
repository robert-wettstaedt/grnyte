import { Stack } from 'expo-router';

import { setProbe } from '@/shell/probe';

// List probe only: open the sheet at full height, so a link can start the scripted scroll.
const LIST_PROBE = false;

const sheet = {
  presentation: 'formSheet' as const,
  sheetAllowedDetents: [0.2, 0.5, 1],
  sheetInitialDetentIndex: 1,
  sheetLargestUndimmedDetentIndex: 1,
  sheetGrabberVisible: true,
  gestureEnabled: false,
};

// Detent events, shown on the map so a screenshot records them (#1264 item 10).
const listeners = {
  sheetDetentChange: (e: { data: { index: number; stable: boolean } }) =>
    setProbe({ detent: `${e.data.index}${e.data.stable ? ' stable' : ' moving'}` }),
};

export default function TabStack() {
  return (
    <Stack>
      <Stack.Screen name="index" options={{ headerShown: false }} />
      {/* Option A: the place sheet is a router formSheet with its own stack inside. */}
      <Stack.Screen name="place" options={{ ...sheet, sheetInitialDetentIndex: LIST_PROBE ? 2 : 1, headerShown: false }} listeners={listeners as never} />
      {/* Option A2: one formSheet screen that keeps the place history itself. */}
      <Stack.Screen name="sheet" options={{ ...sheet, headerShown: false }} listeners={listeners as never} />
      <Stack.Screen name="markers" options={{ headerShown: false }} />
      <Stack.Screen name="route/[id]" options={{ title: 'Route' }} />
    </Stack>
  );
}
