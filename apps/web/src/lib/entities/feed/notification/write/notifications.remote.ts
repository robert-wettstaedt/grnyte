import { command } from '$app/server'
import { endpointSchema } from '../model/dto'
import * as body from '../push/testPush.server'

export const sendTestPush = command(endpointSchema, body.sendTestPush)
