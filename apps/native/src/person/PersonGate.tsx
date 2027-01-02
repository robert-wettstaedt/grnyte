import { Stack, useIsFocused } from 'expo-router'
import type { ReactNode } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { NOBODY } from '../account/nobody'
import { missingNotice } from '../pages/missingNotice'
import { ListNotice } from '../profile/routes/list/ListNotice'
import { useBarInset } from '../shell/barInset'
import { usePerson } from './usePerson'

interface Props {
  /** The page, for the climber or for nobody while they are still read: it then shows its placeholders. */
  children: (person: { account: string; name?: string }) => ReactNode
  /** `users.nid`. */
  id: number
  /** Of the page, in the title bar in every state. */
  title: string
}

/** A page about one climber: it never reads for the signed-in person in their place, and says why they are missing. */
export function PersonGate({ children, id, title }: Props) {
  const inset = useBarInset()
  const focused = useIsFocused()
  const read = usePerson(id)
  const notice = 'person' in read ? undefined : missingNotice({ onRetry: read.retry, state: read.state, what: 'user' })
  return (
    <>
      <Stack.Screen options={{ title }} />
      {notice ? (
        // Measured here, the insets include the bars of this page.
        <SafeAreaProvider>
          <ListNotice announce={focused} bottom={inset} notice={notice} />
        </SafeAreaProvider>
      ) : (
        children('person' in read ? read.person : { account: NOBODY })
      )}
    </>
  )
}
