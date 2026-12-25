import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import { formatCompactCount } from '@grnyte/shared/i18n/count'
import { Stack, useRouter } from 'expo-router'
import { Button, ScrollView } from 'react-native'
import { LoadingScreen } from '../../../loading/screen/LoadingScreen'
import { m } from '../../../paraglide/messages'
import { figureText } from '../../../profile/header/figureText'
import { ProfileHeader } from '../../../profile/header/ProfileHeader'
import { useNumbers } from '../../../profile/useNumbers'
import { SettingsButton } from '../../../settings/SettingsButton'
import { useGradeOf } from '../../../settings/useGradeOf'
import { useBarInset } from '../../../shell/barInset'
import { useOwnName } from '../../../shell/ownName'
import { useGroupColors } from '../../../ui/group'

export default function Profile() {
  const barInset = useBarInset()
  const router = useRouter()
  const { contributions, hardest, sends } = useNumbers()
  const gradeOf = useGradeOf()
  return (
    <LoadingScreen>
      <Stack.Screen options={{ title: m.profile_title() }} />
      <SettingsButton onPress={() => router.push('/profile/settings')} />
      <ScrollView
        contentContainerStyle={{ paddingBottom: barInset }}
        contentInsetAdjustmentBehavior="automatic"
        style={{ backgroundColor: useGroupColors().page }}
      >
        <ProfileHeader
          contributions={figureText(contributions, formatCompactCount)}
          hardest={figureText(hardest, (gradeFk) => (gradeFk == null ? DASH : gradeOf(gradeFk)))}
          name={useOwnName()}
          sends={figureText(sends, formatCompactCount)}
        />
        {/* Temporary, with the page it opens (#1150). */}
        <Button onPress={() => router.push('/profile/debug')} testID="openDebug" title="Debug" />
      </ScrollView>
    </LoadingScreen>
  )
}
