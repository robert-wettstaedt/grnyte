import { query } from '$app/server'
import * as body from '../membership/region/admin/stats.server'
import { regionFkSchema } from '../membership/region/model/dto'

export const regionStats = query(regionFkSchema, body.regionStatsQuery)

export const listAllRegions = query(body.listAllRegionsQuery)
