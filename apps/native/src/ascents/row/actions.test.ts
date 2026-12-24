import { userRegion } from '@grnyte/shared/entities/membership/region/access.harness'
import {
  REGION_PERMISSION_ADMIN,
  REGION_PERMISSION_DELETE,
  REGION_PERMISSION_EDIT,
  REGION_PERMISSION_READ,
} from '@grnyte/shared/entities/membership/region/permissions'
import { expect, it } from 'vitest'
import { ascentActions } from './actions'

const MEMBER = [userRegion(1, REGION_PERMISSION_READ)]
const MAINTAINER = [userRegion(1, REGION_PERMISSION_READ, REGION_PERMISSION_EDIT)]
const ADMIN = [
  userRegion(1, REGION_PERMISSION_READ, REGION_PERMISSION_EDIT, REGION_PERMISSION_DELETE, REGION_PERMISSION_ADMIN),
]
const THEIRS = { createdBy: 8, regionFk: 1 }

it('lets the climber edit and delete their own ascent, and not report it', () => {
  expect(ascentActions(MEMBER, 8, THEIRS)).toEqual(['edit', 'delete'])
})

it('lets a member and a maintainer report someone else’s ascent, and nothing more', () => {
  expect(ascentActions(MEMBER, 7, THEIRS)).toEqual(['report'])
  expect(ascentActions(MAINTAINER, 7, THEIRS)).toEqual(['report'])
})

it('lets a region admin edit and delete anyone’s ascent in place of reporting it', () => {
  expect(ascentActions(ADMIN, 7, THEIRS)).toEqual(['edit', 'delete'])
})

it('offers nothing in a region the reader is no member of, nor before their profile arrived', () => {
  expect(ascentActions(MEMBER, 7, { createdBy: 8, regionFk: 2 })).toEqual([])
  expect(ascentActions([], undefined, { createdBy: 7, regionFk: 1 })).toEqual([])
})
