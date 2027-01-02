import { Stack } from 'expo-router'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import { countLabel } from './count'

interface Props {
  onPress: () => void
  /** As `useUnread` answers it. */
  unread: number | undefined
}

/** The bell in the top bar of the page it is drawn in, with the system's badge, which VoiceOver reads after the name. */
export function InboxButton({ onPress, unread }: Props) {
  const count = countLabel(unread)
  return (
    <Stack.Toolbar placement="right">
      <Stack.Toolbar.Button icon={nativeIcon('bell')} onPress={onPress}>
        <Stack.Toolbar.Label>{m.notifications_title()}</Stack.Toolbar.Label>
        {count && <Stack.Toolbar.Badge>{count}</Stack.Toolbar.Badge>}
      </Stack.Toolbar.Button>
    </Stack.Toolbar>
  )
}
