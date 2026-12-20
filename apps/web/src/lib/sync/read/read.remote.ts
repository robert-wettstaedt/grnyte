import { query } from '$app/server'
import * as body from './read.server'

export const readQuery = query(body.readQuerySchema, body.readQuery)
