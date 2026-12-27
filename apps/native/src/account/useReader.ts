import { useQuery } from '@powersync/react'
import { getLocales } from 'expo-localization'
import { useSignedIn } from '../sync/collections'
import { ACCESS_SQL, READER_SQL, toReader, type Reader, type ReaderRecord } from './reader'

/** The signed-in person, live from the device. `ready`: both are read, so no access in a region means that. */
export function useReader(): Reader & { ready: boolean } {
  const { account } = useSignedIn()
  const profile = useQuery<ReaderRecord>(READER_SQL, [account])
  const grants = useQuery<{ permission: string; region_fk: number }>(ACCESS_SQL, [account])
  return {
    ...toReader(profile.data[0], grants.data, getLocales()[0]?.regionCode ?? undefined),
    ready: !grants.isLoading && !profile.isLoading,
  }
}
