import { settingsQueue } from '@grnyte/shared/entities/membership/user/queue'
import { enqueue } from '@grnyte/shared/queue/queue'
import { usePowerSync, useQuery } from '@powersync/react'
import { Stack, useRouter } from 'expo-router'
import { m } from '../../../paraglide/messages'
import { getLocale } from '../../../paraglide/runtime'
import { useRegions } from '../../../regions/useRegions'
import { SettingsForm, type Settings as Stored } from '../../../settings/SettingsForm'
import { openLanguage, openNotifications } from '../../../settings/system'
import { useSignedIn } from '../../../sync/collections'

/** The account's settings, read from the device. A choice shows at once and is sent when there is a connection. */
export default function Settings() {
  const db = usePowerSync()
  const { account } = useSignedIn()
  const router = useRouter()
  const regions = useRegions()
  // English is what push and the digest send with no language stored.
  const row = useQuery<Stored>(
    `select coalesce(contact_locale, 'en') as contactLocale, grading_scale as gradingScale, unit_system as unitSystem
     from user_settings where auth_user_fk = ?`,
    [account],
  ).data[0]
  return (
    <>
      <Stack.Screen options={{ title: m.settings_title() }} />
      {/* No row yet, while it loads or before the first sync: defaults would pass for the account's choices. */}
      {row != null && (
        <SettingsForm
          language={getLocale()}
          onChange={(choice) => void enqueue(db, 'users.updateSettings', settingsQueue, choice, account)}
          onLanguage={openLanguage}
          onNotifications={openNotifications}
          onRegion={(id) => router.push(`/profile/regions/${id}`)}
          regions={regions}
          settings={row}
        />
      )}
    </>
  )
}
