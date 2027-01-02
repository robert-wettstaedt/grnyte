import { router, useIsFocused } from 'expo-router'
import { useSyncExternalStore } from 'react'
import { useNow } from '../../i18n/ago'
import { openMedia } from '../../media/open'
import { useOpenTarget } from '../../pages/useOpenTarget'
import { openNotifications } from '../../settings/system'
import { useGradeOf } from '../../settings/useGradeOf'
import { useBarInset } from '../../shell/barInset'
import { push } from '../../sync/native'
import type { PillOffer } from '../../ui/pill/pill'
import { usePillOffer } from '../../ui/pill/usePillOffer'
import { useInbox } from '../data/useInbox'
import { InboxList } from './InboxList'
import type { Lead } from './leads'

const LOADING: PillOffer = { kind: 'syncing' }

/** The reader's inbox. It stands inside a `SafeAreaProvider` of its page, whose insets include the bars. */
export function InboxScreen() {
  const inFront = useIsFocused()
  const { retry, rows, state } = useInbox({ inFront })
  const follow = useOpenTarget()
  const view = useSyncExternalStore(push.subscribe, push.view)
  usePillOffer(state === 'arriving' ? LOADING : undefined)

  const open = (lead: Lead) => ('file' in lead ? openMedia({ id: lead.file }, [{ id: lead.file }]) : follow(lead))
  return (
    <InboxList
      announce={inFront}
      bottom={useBarInset()}
      gradeOf={useGradeOf()}
      now={useNow()}
      offer={{
        onDismiss: () => void push.dismiss(),
        onEnable: push.enable,
        onOpenSettings: openNotifications,
        view,
      }}
      onFeed={() => router.dismissTo('/feed')}
      onOpen={open}
      onRetry={retry}
      rows={rows}
      state={state}
    />
  )
}
