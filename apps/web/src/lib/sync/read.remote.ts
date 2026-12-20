// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { query } from '$app/server'
import * as body from './read/read.server'

export const readQuery = query(body.readQuerySchema, body.readQuery)
