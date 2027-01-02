import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import { formatCompactCount } from '@grnyte/shared/i18n/count'
import { useIsFocused } from 'expo-router'
import type { ReactElement } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { useReader } from '../account/useReader'
import { LogbookList } from '../ascents/logbook/page/LogbookList'
import { useLogbook } from '../ascents/logbook/useLogbook'
import { useAscentRow } from '../ascents/row/useAscentRow'
import { useNow } from '../i18n/ago'
import { openPage } from '../pages/onTab'
import { figureText } from '../profile/header/figureText'
import { ProfileHeader } from '../profile/header/ProfileHeader'
import { useNumbers } from '../profile/numbers/useNumbers'
import type { ProjectList } from '../profile/projects/sections'
import { useProjectSections } from '../profile/projects/useProjectSections'
import { useGradeOf } from '../settings/useGradeOf'
import { useBarInset } from '../shell/barInset'
import { GROUP } from '../ui/group'

interface Props {
  /** Whose profile: `NOBODY` while that climber is still read, which shows as loading. */
  account: string
  /** Below the header, scrolling with it. */
  headerEnd?: ReactElement
  /** `undefined` until it is read. */
  name: string | undefined
  /** Opens the page with all projects of a list. */
  onAll: (list: ProjectList) => void
  /** Only on the reader's own profile: where to look for a first route. */
  onExplore?: () => void
}

/** What a profile shows below its title bar: the header, the days of the logbook and the lists made from them. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function ProfileBody({ account, headerEnd, name, onAll, onExplore }: Props) {
  const barInset = useBarInset()
  const focused = useIsFocused()
  const now = useNow()
  const { contributions, hardest, sends } = useNumbers(account)
  const gradeOf = useGradeOf()
  const logbook = useLogbook(account)
  const rowOf = useAscentRow(useReader(), 'logbook')
  const sections = useProjectSections({
    days: logbook.days,
    onAll,
    onOpen: (id) => openPage(`/routes/${id}`),
    whole: logbook.whole,
  })
  return (
    // Measured here, the insets include the bars of this page.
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
            {headerEnd}
          </>
        }
        now={now}
        onExplore={onExplore}
        onRetry={logbook.retry}
        rowOf={(ascent) => ({
          ...rowOf(ascent, ascent.route.name),
          onRoute: () => openPage(`/routes/${ascent.route.id}`),
        })}
        sections={sections}
        state={logbook.state}
      />
    </SafeAreaProvider>
  )
}
