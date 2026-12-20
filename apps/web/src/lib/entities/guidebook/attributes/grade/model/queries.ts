import * as z from '$lib/components/forms/validation/zod'
import { authenticatedUserCan } from '$lib/sync/permissions'
import { zql } from '$lib/sync/zql-schema.gen'
import { defineQuery } from '@rocicorp/zero'

export const gradesQueryDefs = {
  listGrades: defineQuery(
    z.undefined(),
    authenticatedUserCan(() => zql.grades.orderBy('id', 'asc')),
  ),
}
