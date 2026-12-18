import { query } from '$app/server'
import * as z from '$lib/forms/zod'
import * as body from '$lib/sync/read.server'

// The previous release's endpoint id, for tabs still on it; remove one release after this one (issue 1252).
export const readQuery = query(z.object({ args: z.unknown(), as: z.string(), name: z.string() }), body.readQuery)
