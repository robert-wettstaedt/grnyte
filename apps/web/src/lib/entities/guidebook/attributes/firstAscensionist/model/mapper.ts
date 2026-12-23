import { queries } from '$lib/sync/zero/query/queries'
import type { QueryRow } from '$lib/sync/zero/types'
import type { FirstAscensionist } from './dto'

export type FirstAscensionistRow = QueryRow<typeof queries.listFirstAscensionists>

export function toFirstAscensionist(row: FirstAscensionistRow): FirstAscensionist {
  return {
    id: row.id,
    name: row.name,
    userFk: row.userFk ?? undefined,
    username: row.user?.username,
  }
}
