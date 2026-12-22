import en from '@grnyte/shared/messages/en'
import { Alert, Button } from 'react-native'
import { app } from '../../sync/native'

/** Temporary. Asks before discarding changes that have not uploaded, with a stock alert. */
export function SignOutButton() {
  const press = async () => {
    const result = await app.signOut()
    if (result === 'signedOut') return
    // shortcut: the catalogue's line is a plural the temporary screens cannot format, replaced with #1301's runtime.
    Alert.alert(en.settings_signOutQueuedTitle, `${en.queued_notUploaded}: ${result.left}`, [
      { style: 'cancel', text: en.common_cancel },
      { onPress: () => void app.signOut({ discard: true }), style: 'destructive', text: en.settings_signOutAnyway },
    ])
  }
  return <Button onPress={() => void press()} testID="signOut" title={en.settings_signOut} />
}
