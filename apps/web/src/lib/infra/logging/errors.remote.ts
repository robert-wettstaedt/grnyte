import { query } from '$app/server'
import * as body from './errors.server'

export const listErrorLogs = query(body.listErrorLogs)
