import { command, query } from '$app/server'
import { clientErrorSchema } from './dto'
import * as body from './errors.server'

export const logClientError = command(clientErrorSchema, body.logClientError)

export const listErrorLogs = query(body.listErrorLogs)
