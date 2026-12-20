import { query } from '$app/server'
import * as z from '$lib/components/forms/validation/zod'
import * as body from './read/read.server'

export const readQuery = query(z.object({ args: z.unknown(), as: z.string(), name: z.string() }), body.readQuery)
