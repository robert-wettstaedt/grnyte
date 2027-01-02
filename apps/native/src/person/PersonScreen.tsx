import { useLocalSearchParams } from 'expo-router'
import { openPage } from '../pages/onTab'
import { m } from '../paraglide/messages'
import { PersonGate } from './PersonGate'
import { ProfileBody } from './ProfileBody'

/** The profile of any climber the device holds, pushed over the page it was opened from. */
export function PersonScreen() {
  const id = Number(useLocalSearchParams<{ id: string }>().id)
  return (
    <PersonGate id={id} title={m.profile_title()}>
      {({ account, name }) => (
        <ProfileBody account={account} name={name} onAll={(list) => openPage(`/users/${id}/list/${list}-projects`)} />
      )}
    </PersonGate>
  )
}
