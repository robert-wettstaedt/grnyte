// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { command, query } from '$app/server'
import { clientErrorSchema } from '../infra/logging/dto'
import * as body from '../infra/logging/errors.server'

export const logClientError = command(clientErrorSchema, body.logClientError)

export const listErrorLogs = query(body.listErrorLogs)
