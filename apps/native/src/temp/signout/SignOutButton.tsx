import { Alert, Button } from 'react-native'
import { m } from '../../paraglide/messages'
import { app } from '../../sync/native'

/** Temporary. Asks before discarding changes that have not uploaded, with a stock alert. */
export function SignOutButton() {
  const press = async () => {
    const result = await app.signOut()
    if (result === 'signedOut') return
    Alert.alert(m.settings_signOutQueuedTitle(), m.settings_signOutQueued({ count: result.left }), [
      { style: 'cancel', text: m.common_cancel() },
      { onPress: () => void app.signOut({ discard: true }), style: 'destructive', text: m.settings_signOutAnyway() },
    ])
  }
  return <Button onPress={() => void press()} testID="signOut" title={m.settings_signOut()} />
}
