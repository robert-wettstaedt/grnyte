import { useQuery } from '@powersync/react'
import { useSignedIn } from '../sync/collections'

/** The signed-in person's username, `undefined` until it has synced. */
export function useOwnName() {
  const { account } = useSignedIn()
  return useQuery<{ username: string }>('select username from users where auth_user_fk = ?', [account]).data[0]
    ?.username
}
