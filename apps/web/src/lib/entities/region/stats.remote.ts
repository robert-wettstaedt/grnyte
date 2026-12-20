// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { query } from '$app/server'
import * as body from '../membership/region/admin/stats.server'
import { regionFkSchema } from '../membership/region/model/dto'

export const regionStats = query(regionFkSchema, body.regionStatsQuery)

export const listAllRegions = query(body.listAllRegionsQuery)
