import { useStatus } from '@powersync/react'
import { useReader } from '../../../account/useReader'
import type { FirstAscensionistsPageProps } from '../../../forms/fields/firstAscensionists/useRows'
import { useOwnName } from '../../../shell/ownName'
import { useSignedIn } from '../../../sync/collections'
import { answerOf } from '../../../sync/read/answer'
import { useRead } from '../../../sync/read/useRead'
import { PEOPLE_SQL } from './people'

interface Person {
  name: string
  userFk: null | number
  username: null | string
}

/** Who can be a first ascensionist in a region, for `FirstAscensionistsPage`. */
// fallow-ignore-next-line complexity -- CRAP only: a hook over live reads; the statement has its test, checked on devices
export function usePeople(region = -1): Pick<FirstAscensionistsPageProps, 'answer' | 'me' | 'region'> {
  const { openedAt } = useSignedIn()
  const synced = answerOf(useStatus(), ['guidebook'], openedAt)
  const { answered, data } = useRead<Person>(PEOPLE_SQL, [region], synced === 'answered')
  const { id } = useReader()
  const username = useOwnName()
  return {
    // Only a complete list can say that a name is new.
    answer: answered ? synced : 'arriving',
    me: id == null || username == null ? undefined : { id, username },
    region: data.map(({ name, userFk, username }) => ({ name, userFk, username: username ?? undefined })),
  }
}
