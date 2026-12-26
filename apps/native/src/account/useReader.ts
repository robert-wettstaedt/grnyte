import { useQuery } from '@powersync/react'
import { getLocales } from 'expo-localization'
import { useSignedIn } from '../sync/collections'
import { ACCESS_SQL, READER_SQL, toReader, type Reader, type ReaderRecord } from './reader'

/** The signed-in person, live from the device. */
export function useReader(): Reader {
  const { account } = useSignedIn()
  const record = useQuery<ReaderRecord>(READER_SQL, [account]).data[0]
  const grants = useQuery<{ permission: string; region_fk: number }>(ACCESS_SQL, [account]).data
  return toReader(record, grants, getLocales()[0]?.regionCode ?? undefined)
}
