import {
  REGION_PERMISSION_ADMIN,
  REGION_PERMISSION_DELETE,
  REGION_PERMISSION_EDIT,
  REGION_PERMISSION_READ,
} from '@grnyte/shared/entities/membership/region/permissions'
import type { UserRegion } from '../src/lib/entities/membership/region/model/dto'
import { readRegionSettings } from '../src/lib/entities/membership/region/settings/settings'
import type { User } from '../src/lib/entities/membership/user/model/dto'

/** The three permission tiers, as `parameters.globalState` fixtures. Region 1 throughout, so a
 *  story's entity only needs `regionFk: 1` to be governed by these. */
const region = (permissions: UserRegion['permissions'], role: UserRegion['role']): UserRegion[] => [
  {
    layersComplete: true,
    name: 'Fontainebleau',
    permissions,
    regionFk: 1,
    role,
    settings: readRegionSettings({}).settings,
    synced: true,
    tagsComplete: true,
  },
]

export const MEMBER = region([REGION_PERMISSION_READ], 'region_user')

export const MAINTAINER = region([REGION_PERMISSION_READ, REGION_PERMISSION_EDIT], 'region_maintainer')

export const ADMIN = region(
  [REGION_PERMISSION_READ, REGION_PERMISSION_EDIT, REGION_PERMISSION_DELETE, REGION_PERMISSION_ADMIN],
  'region_admin',
)

/** The signed-in user the delete predicates compare `createdBy` against. */
export const USER: User = { id: 1, username: 'chalky', userSettings: undefined }
