import { Stack, useIsFocused, useRouter } from 'expo-router'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useReader } from '../../../../account/useReader'
import { useNow } from '../../../../i18n/ago'
import { openPage } from '../../../../pages/onTab'
import { m } from '../../../../paraglide/messages'
import { useBarInset } from '../../../../shell/barInset'
import { GROUP } from '../../../../ui/group'
import { useAscentRow } from '../../../row/useAscentRow'
import { useLogbook } from '../../useLogbook'
import { ascentCount, dayItems } from '../days'
import { countOf } from './count'
import { SessionList } from './SessionList'

/** The page with all days of the signed-in person's logbook. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function SessionListPage() {
  const inset = useBarInset()
  const focused = useIsFocused()
  const now = useNow()
  const router = useRouter()
  const { days, derived, retry, state } = useLogbook()
  const rowOf = useAscentRow(useReader(), 'logbook')
  const ascents = ascentCount(days)
  return (
    <>
      <Stack.Screen options={{ title: m.profile_sessions() }} />
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        <SessionList
          announce={focused}
          bottom={inset + GROUP.margin}
          count={countOf(derived(ascents), ascents)}
          items={dayItems(days, now)}
          // Not `navigate`: over a page in that tab it would put a second map.
          onExplore={() => router.dismissTo('/explore')}
          onRetry={retry}
          rowOf={(ascent) => ({
            ...rowOf(ascent, ascent.route.name),
            onRoute: () => openPage(`/routes/${ascent.route.id}`),
          })}
          state={state}
        />
      </SafeAreaProvider>
    </>
  )
}
