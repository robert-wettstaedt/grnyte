import { command } from '$app/server'
import { endpointSchema } from '../feed/notification/model/dto'
import * as body from '../feed/notification/push/testPush.server'

export const sendTestPush = command(endpointSchema, body.sendTestPush)
