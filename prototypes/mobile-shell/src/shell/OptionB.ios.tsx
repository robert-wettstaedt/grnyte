import { BottomSheet, Group, Host, NavigationDestination, NavigationStack, RNHostView } from '@expo/ui/swift-ui';
import {
  frame,
  interactiveDismissDisabled,
  navigationTitle,
  presentationBackgroundInteraction,
  presentationDetents,
  presentationDragIndicator,
} from '@expo/ui/swift-ui/modifiers';
import { router } from 'expo-router';
import { View } from 'react-native';
import type { PresentationDetent } from '@expo/ui/swift-ui/modifiers';
import { useEffect, useState } from 'react';

import { PlaceContent } from './PlaceContent';
import { setProbe, useProbe } from './probe';

/** Option B: Expo UI's SwiftUI sheet with a SwiftUI NavigationStack for the place history. */
export function OptionB() {
  const { bPlace } = useProbe();
  const [path, setPath] = useState<string[]>([]);
  // A place chosen on the map while the sheet is open is pushed, as in option A.
  const [root, setRoot] = useState<string | null>(null);
  const [detent, setDetent] = useState<PresentationDetent>('medium');
  useEffect(() => {
    if (bPlace == null) return;
    if (root == null) setRoot(bPlace);
    else if (bPlace !== (path[path.length - 1] ?? root)) setPath((p) => [...p, bPlace]);
  }, [bPlace]);
  const close = () => {
    setRoot(null);
    setPath([]);
    setProbe({ bPlace: null });
  };
  const fill = frame({ maxWidth: Infinity, maxHeight: Infinity });
  const content = (id: string) => (
    <RNHostView>
      <View style={{ flex: 1 }}>
      <PlaceContent
        id={id}
        onOpen={(child) => setPath((p) => [...p, child])}
        onRoute={(r) => router.push(`/explore/route/${r}` as never)}
        onClose={close}
      />
      </View>
    </RNHostView>
  );
  return (
    <Host style={{ position: 'absolute', width: 1, height: 1 }}>
      <BottomSheet isPresented={root != null} onIsPresentedChange={(open) => !open && close()}>
        <Group
          modifiers={[
            presentationDetents([{ fraction: 0.2 }, 'medium', 'large'], {
              selection: detent,
              onSelectionChange: (d) => {
                setDetent(d);
                setProbe({ detent: `B ${JSON.stringify(d)}` });
              },
            }),
            presentationBackgroundInteraction({ type: 'enabledUpThrough', detent: 'medium' }),
            interactiveDismissDisabled(),
            presentationDragIndicator('visible'),
          ]}>
          {root != null && (
            <NavigationStack path={path} onPathChange={setPath}>
              <Group modifiers={[fill, navigationTitle(`Place ${root}`)]}>{content(root)}</Group>
              {path.map((id) => (
                <NavigationDestination key={id} value={id}>
                  <Group modifiers={[fill, navigationTitle(`Place ${id}`)]}>{content(id)}</Group>
                </NavigationDestination>
              ))}
            </NavigationStack>
          )}
        </Group>
      </BottomSheet>
    </Host>
  );
}
