import { router, Stack, useLocalSearchParams } from 'expo-router';

import { PlaceContent } from '@/shell/PlaceContent';

/** Option A: one route per place inside the formSheet's own stack. */
export default function Place() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <>
      <Stack.Screen options={{ title: `Place ${id}` }} />
      <PlaceContent
        id={id}
        onOpen={(child) => router.push(`/explore/place/${child}` as never)}
        onRoute={(r, where) => router.push((where === 'sheet' ? `/explore/place/r/${r}` : `/explore/route/${r}`) as never)}
      />
    </>
  );
}
