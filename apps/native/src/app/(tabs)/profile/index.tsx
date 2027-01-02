import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import { formatCompactCount } from '@grnyte/shared/i18n/count'
import { Stack, useIsFocused, useRouter } from 'expo-router'
import { Button } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useReader } from '../../../account/useReader'
import { LogbookList } from '../../../ascents/logbook/page/LogbookList'
import { useLogbook } from '../../../ascents/logbook/useLogbook'
import { useAscentRow } from '../../../ascents/row/useAscentRow'
import { useNow } from '../../../i18n/ago'
import { openPage } from '../../../pages/onTab'
import { m } from '../../../paraglide/messages'
import { figureText } from '../../../profile/header/figureText'
import { ProfileHeader } from '../../../profile/header/ProfileHeader'
import { useNumbers } from '../../../profile/numbers/useNumbers'
import { useProjectSections } from '../../../profile/projects/useProjectSections'
import { useFirstAscentSection } from '../../../profile/routes/firstAscents/useFirstAscentSection'
import { SettingsButton } from '../../../settings/SettingsButton'
import { useGradeOf } from '../../../settings/useGradeOf'
import { useBarInset } from '../../../shell/barInset'
import { useOwnName } from '../../../shell/ownName'
import { GROUP } from '../../../ui/group'

// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export default function Profile() {
  const barInset = useBarInset()
  const focused = useIsFocused()
  const now = useNow()
  const router = useRouter()
  const { contributions, hardest, sends } = useNumbers()
  const gradeOf = useGradeOf()
  const name = useOwnName()
  const logbook = useLogbook()
  const rowOf = useAscentRow(useReader(), 'logbook')
  const sections = useProjectSections({
    days: logbook.days,
    onAll: (list) => router.push(`/profile/list/${list}-projects`),
    onOpen: (id) => openPage(`/routes/${id}`),
    whole: logbook.whole,
  })
  const firstAscents = useFirstAscentSection({
    logbook: logbook.state,
    onAll: () => router.push('/profile/list/first-ascents'),
    onOpen: (id) => openPage(`/routes/${id}`),
    whole: logbook.whole,
  })
  return (
    <>
      <Stack.Screen options={{ title: m.profile_title() }} />
      <SettingsButton onPress={() => router.push('/profile/settings')} />
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        <LogbookList
          announce={focused}
          // A section's card would end on the bar.
          bottom={barInset + GROUP.margin}
          days={logbook.days}
          header={
            <>
              <ProfileHeader
                contributions={figureText(contributions, formatCompactCount)}
                hardest={figureText(hardest, (gradeFk) => (gradeFk == null ? DASH : gradeOf(gradeFk)))}
                name={name}
                sends={figureText(sends, formatCompactCount)}
              />
              {/* Temporary, with the page it opens (#1150). */}
              <Button onPress={() => router.push('/profile/debug')} testID="openDebug" title="Debug" />
            </>
          }
          now={now}
          // Not `navigate`: over a page in that tab it would put a second map.
          onExplore={() => router.dismissTo('/explore')}
          onRetry={logbook.retry}
          rowOf={(ascent) => ({
            ...rowOf(ascent, ascent.route.name),
            onRoute: () => openPage(`/routes/${ascent.route.id}`),
          })}
          // A project section holds its routes for a moment after the last ascent is gone.
          sections={[...(logbook.state === 'rows' ? sections : []), ...firstAscents.sections]}
          state={firstAscents.pending ? 'loading' : logbook.state}
        />
      </SafeAreaProvider>
    </>
  )
}
