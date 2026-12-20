import { query } from '$app/server'
import { getLocale } from '$lib/paraglide/runtime'
import * as body from '../membership/region/admin/stats.server'
import { regionFkSchema } from '../membership/region/model/dto'

export const regionStats = query(regionFkSchema, (input) => body.regionStats(input, getLocale()))

export const listAllRegions = query(() => body.listAllRegions(getLocale()))
