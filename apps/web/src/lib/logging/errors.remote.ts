import { command, query } from '$app/server'
import { clientErrorSchema } from '../infra/logging/dto'
import * as body from '../infra/logging/errors.server'

export const logClientError = command(clientErrorSchema, body.logClientError)

export const listErrorLogs = query(body.listErrorLogs)
