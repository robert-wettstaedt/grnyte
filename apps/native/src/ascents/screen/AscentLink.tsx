import { useQuery, useStatus } from '@powersync/react'
import { Redirect, Stack, useLocalSearchParams, type Href } from 'expo-router'
import { ScrollView, Text } from 'react-native'
import { RowPlaceholders } from '../../loading/row/RowPlaceholders'
import { LoadingScreen } from '../../loading/screen/LoadingScreen'
import { onTab } from '../../pages/onTab'
import { m } from '../../paraglide/messages'
import { useBarInset } from '../../shell/barInset'
import { useTheme } from '../../theme/useTheme'
import { ASCENT_ROUTE_SQL } from '../ascent'

/** A link to one ascent: it becomes its route's list with that row open. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function AscentLink() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { muted } = useTheme()
  const inset = useBarInset()
  const synced = useStatus().forStream({ name: 'region_activity', parameters: null })?.subscription.hasSynced === true
  const found = useQuery<{ route_fk: number }>(ASCENT_ROUTE_SQL, [Number(id)])
  const route = found.data[0]?.route_fk
  if (route != null) return <Redirect href={`${onTab(`/routes/${route}/ascents`)}?ascent=${Number(id)}` as Href} />
  return (
    <LoadingScreen>
      <Stack.Screen options={{ title: m.ascents_title() }} />
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: 16 + inset }}
        contentInsetAdjustmentBehavior="automatic"
      >
        {synced && !found.isLoading ? (
          <Text accessibilityLiveRegion="polite" style={{ color: muted, fontSize: 15, lineHeight: 20 }}>
            {m.ascents_notFound()}
          </Text>
        ) : (
          <RowPlaceholders lead="avatar" />
        )}
      </ScrollView>
    </LoadingScreen>
  )
}
