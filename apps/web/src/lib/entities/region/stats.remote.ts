import { query } from '$app/server'
import { getLocale } from '$lib/paraglide/runtime'
import { regionFkSchema } from './dto'
import * as body from './stats.server'

export const regionStats = query(regionFkSchema, (input) => body.regionStats(input, getLocale()))

export const listAllRegions = query(() => body.listAllRegions(getLocale()))
