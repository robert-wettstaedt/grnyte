import { useStatus } from '@powersync/react'
import { isOffline } from '../sync/read/offline'
import { useRead } from '../sync/read/useRead'
import { useSynced } from '../sync/read/useSynced'
import { PERSON_SQL, personOf, type PersonRecord } from './person'

/** One climber by `users.nid`, live from the device, or why they are not there. */
export function usePerson(id: number) {
  const offline = isOffline(useStatus())
  const synced = useSynced('members')
  const { data, retry, ...read } = useRead<PersonRecord>(PERSON_SQL, [id], synced)
  return { ...personOf(data.at(0), { ...read, offline, synced }), retry }
}
