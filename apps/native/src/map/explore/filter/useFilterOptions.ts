import {
  groupFirstAscensionists,
  type FirstAscensionistGroup,
} from '@grnyte/shared/entities/guidebook/firstAscensionist/group'
import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { allTags, readTags } from '@grnyte/shared/entities/membership/region/tags'
import { useQuery } from '@powersync/react'
import { useGrades } from '../../../markdown/names/grades'
import { useSignedIn } from '../../../sync/collections'
import { storedSetting } from '../../layers/region/regions'

export interface FilterOptions {
  firstAscensionists: FirstAscensionistGroup[]
  /** Low to high. */
  grades: Grade[]
  /** The reader's id. */
  me?: number
  scale: GradingScale
  tags: string[]
}

export function useFilterOptions(): FilterOptions {
  const { account } = useSignedIn()
  const climbers = useQuery<{ id: number; name: string; userFk: null | number }>(
    'select nid as id, name, user_fk as userFk from first_ascensionists order by nid',
  )
  const regions = useQuery<{ settings: null | string }>('select settings from regions')
  const me = useQuery<{ nid: number }>('select nid from users where auth_user_fk = ?', [account]).data[0]?.nid
  const own = useQuery<{ grading_scale: GradingScale | null }>(
    'select grading_scale from user_settings where auth_user_fk = ?',
    [account],
  ).data[0]
  return {
    // shortcut: English order until the language runtime lands (#1301).
    firstAscensionists: groupFirstAscensionists(
      climbers.data.map(({ userFk, ...climber }) => ({ ...climber, userFk: userFk ?? undefined })),
      'en',
    ),
    grades: useGrades().map(({ FB, id, V }) => ({ FB: FB ?? undefined, id, V: V ?? undefined })),
    me,
    scale: own?.grading_scale ?? 'FB',
    tags: allTags(regions.data.map(({ settings }) => readTags(storedSetting(settings, 'tags')).tags)),
  }
}
