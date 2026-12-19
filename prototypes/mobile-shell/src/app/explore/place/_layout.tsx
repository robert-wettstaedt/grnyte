import { router, Stack } from 'expo-router';
import { Pressable, Text } from 'react-native';

/** The stack inside the sheet: one route per place, so back walks the places opened in it. */
export default function PlaceStack() {
  return (
    <Stack
      screenOptions={{
        fullScreenGestureEnabled: true,
        // Spec: the header holds title, facts and close only; back is the gesture.
        headerBackVisible: false,
        headerRight: () => (
          <Pressable onPress={() => router.dismissTo('/explore')} hitSlop={12} accessibilityLabel="Close">
            <Text style={{ fontSize: 17 }}>✕</Text>
          </Pressable>
        ),
      }}
    />
  );
}
