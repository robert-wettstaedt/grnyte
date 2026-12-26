import { useStatus } from '@powersync/react'
import { Redirect, Stack, useIsFocused, useLocalSearchParams, type Href } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { onTab } from '../../pages/onTab'
import { m } from '../../paraglide/messages'
import { useBarInset } from '../../shell/barInset'
import { missing } from '../../sync/read/missing'
import { isOffline } from '../../sync/read/offline'
import { useRead } from '../../sync/read/useRead'
import { ASCENT_ROUTE_SQL } from '../ascent'
import { AscentList } from '../list/AscentList'
import { noticeOf } from './notice'

const nothing = () => undefined

/** A link to one ascent: it becomes its route's list with that row open. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function AscentLink() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const inset = useBarInset()
  const focused = useIsFocused()
  const status = useStatus()
  const synced = status.forStream({ name: 'region_activity', parameters: null })?.subscription.hasSynced === true
  const found = useRead<{ route_fk: number }>(ASCENT_ROUTE_SQL, [Number(id)], synced)
  const route = found.data[0]?.route_fk
  if (route != null) return <Redirect href={`${onTab(`/routes/${route}/ascents`)}?ascent=${Number(id)}` as Href} />
  const why = missing({ ...found, offline: isOffline(status), synced })
  const notice = noticeOf({
    filter: 'all',
    onRetry: found.retry,
    onShowAll: nothing,
    others: false,
    state: why === 'gone' ? 'notFound' : why,
    what: 'ascent',
  })
  return (
    <>
      <Stack.Screen options={{ title: m.ascents_title() }} />
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        <AscentList
          bottom={inset}
          community={[]}
          loading={why === 'loading'}
          mine={[]}
          notice={notice && { ...notice, announce: focused }}
          renderRow={nothing}
        />
      </SafeAreaProvider>
    </>
  )
}
