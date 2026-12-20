import { query } from '$app/server'
import { regionFkSchema } from '../model/dto'
import * as body from './stats.server'

export const regionStats = query(regionFkSchema, body.regionStatsQuery)

export const listAllRegions = query(body.listAllRegionsQuery)
