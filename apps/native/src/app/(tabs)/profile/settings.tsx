import { settingsQueue } from '@grnyte/shared/entities/membership/user/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack } from 'expo-router'
import { LoadingScreen } from '../../../loading/screen/LoadingScreen'
import { useDelayedTrue } from '../../../loading/waiting/useDelayedTrue'
import { WaitingIndicator } from '../../../loading/waiting/WaitingIndicator'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { SettingsForm, type Settings as Stored } from '../../../settings/SettingsForm'
import { openLanguage, openNotifications } from '../../../settings/system'
import { useSignedIn } from '../../../sync/collections'

/** The account's settings, read from the device. A choice shows at once and is sent when there is a connection. */
export default function Settings() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  // English is what push and the digest send with no language stored.
  const row = useQuery<Stored>(
    `select coalesce(contact_locale, 'en') as contactLocale, grading_scale as gradingScale, unit_system as unitSystem
     from user_settings where auth_user_fk = ?`,
    [account],
  ).data[0]
  const waiting = row === undefined
  const indicator = useDelayedTrue(waiting, 500)
  const slow = useDelayedTrue(waiting, 10_000)
  return (
    <LoadingScreen shown={indicator}>
      <Stack.Screen
        options={{ headerRight: () => <WaitingIndicator slow={slow} visible={indicator} />, title: m.settings_title() }}
      />
      <SettingsForm
        language={getLocale()}
        onChange={(choice) => void enqueue(db, 'users.updateSettings', settingsQueue, choice, account)}
        onLanguage={openLanguage}
        onNotifications={openNotifications}
        settings={row}
      />
    </LoadingScreen>
  )
}
