import { router, useLocalSearchParams, useNavigation } from 'expo-router';
import { useEffect, useState } from 'react';
import { BackHandler } from 'react-native';

import { PlaceContent } from '@/shell/PlaceContent';

/** Option A2: one formSheet screen that keeps the place history itself (no nested stack). */
export default function Sheet() {
  const { place } = useLocalSearchParams<{ place: string }>();
  const [history, setHistory] = useState<string[]>([place]);
  const navigation = useNavigation();
  // A new place from the map replaces the content in place and becomes the newest entry.
  useEffect(() => {
    setHistory((h) => (h[h.length - 1] === place ? h : [...h, place]));
  }, [place]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (history.length > 1) {
        setHistory((h) => h.slice(0, -1));
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [history.length]);
  const current = history[history.length - 1];
  return (
    <PlaceContent
      key={current}
      id={current}
      onOpen={(child) => setHistory((h) => [...h, child])}
      onRoute={(r) => router.push(`/explore/route/${r}` as never)}
      onClose={() => navigation.goBack()}
    />
  );
}
