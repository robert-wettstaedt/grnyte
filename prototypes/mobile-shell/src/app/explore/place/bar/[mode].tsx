import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { LogBox, Platform, ScrollView, Text, useWindowDimensions, View } from 'react-native';
import Animated, { measure, useAnimatedRef, useAnimatedStyle, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';

import { ExpoPill } from '@/shell/ExpoPill';
import { useProbe } from '@/shell/probe';

LogBox.ignoreAllLogs(); // the warning banner sits where the toolbar goes

const DETENTS = [0.2, 0.5, 1];

/**
 * Toolbar probe inside the sheet. `mode` picks how the pill behaves while the sheet changes height:
 * - stack: the router's `Stack.Toolbar placement="bottom"` (iOS only works).
 * - settle: the pill moves to the new edge after the sheet has settled.
 * - fade: the pill fades out when a drag starts and returns once the sheet has settled.
 * - track: the pill follows the sheet's edge every frame, measured on the UI thread.
 * A `-plain` suffix drops the primary action. The pill hides at the lowest height in every mode.
 */
export default function BarProbe() {
  const { mode: raw } = useLocalSearchParams<{ mode: string }>();
  const [mode, flag] = raw.split('-');
  const win = useWindowDimensions();
  const probe = useProbe().detent; // "1 stable" | "2 moving" | "-"
  const parsed = parseInt(probe, 10);
  const index = Number.isNaN(parsed) || parsed < 0 ? 1 : parsed;
  const moving = probe.endsWith('moving');

  // iOS sizes the sheet's content to its visible height, so the pill's own bottom edge is enough there.
  // Android keeps the content as tall as the full sheet, so the pill is lifted by the hidden part.
  const root = useAnimatedRef<View>();
  const lift = useSharedValue(0);
  const shown = useSharedValue(1);
  const tracked = mode === 'track';

  useEffect(() => {
    if (!tracked) {
      const target = Platform.OS === 'android' ? win.height * (1 - DETENTS[index]) : 0;
      lift.value = mode === 'fade' ? target : withTiming(target, { duration: 220 });
    }
    const visible = index > 0 && !(mode === 'fade' && moving);
    shown.value = withTiming(visible ? 1 : 0, { duration: 160 });
  }, [index, moving, mode, tracked, win.height, lift, shown]);

  useFrameCallback(() => {
    'worklet';
    if (!tracked) return;
    const m = measure(root);
    if (m) lift.value = Math.max(0, m.pageY + m.height - win.height);
  });

  const pill = useAnimatedStyle(() => ({
    transform: [{ translateY: -lift.value + (1 - shown.value) * 24 }],
    opacity: shown.value,
  }));

  return (
    <Animated.View ref={root} style={{ flex: 1 }} collapsable={false}>
      <Stack.Screen options={{ title: `bar ${raw} · ${probe}` }} />
      {mode === 'stack' && (
        <Stack.Toolbar placement="bottom">
          <Stack.Toolbar.Button icon="chevron.up" accessibilityLabel="Previous" onPress={() => {}} />
          {/* A Text in Stack.Toolbar.View crashed iOS 27.3 in the accessibility traversal (stack overflow in
              _UIFloatingBarContainerView accessibilityLabel) when a test tool read the screen, and did not show. */}
          <Stack.Toolbar.Button onPress={() => {}}>3 of 12</Stack.Toolbar.Button>
          <Stack.Toolbar.Button icon="chevron.down" accessibilityLabel="Next" onPress={() => {}} />
          <Stack.Toolbar.Spacer />
          <Stack.Toolbar.Button icon="plus" onPress={() => {}}>Route</Stack.Toolbar.Button>
        </Stack.Toolbar>
      )}
      <ScrollView nestedScrollEnabled contentInsetAdjustmentBehavior="automatic" contentContainerStyle={{ padding: 16, paddingBottom: 120 }}>
        {Array.from({ length: 40 }, (_, i) => (
          <Text key={i} style={{ paddingVertical: 10, color: '#888' }}>Route {i + 1}</Text>
        ))}
      </ScrollView>
      {mode !== 'stack' && (
        <Animated.View pointerEvents="box-none" style={[{ position: 'absolute', left: 0, right: 0, bottom: 24, alignItems: 'center' }, pill]}>
          <ExpoPill label="3 of 12" primary={flag === 'plain' ? undefined : 'Route'} />
        </Animated.View>
      )}
    </Animated.View>
  );
}
