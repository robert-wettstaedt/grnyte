// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { command } from '$app/server'
import { endpointSchema } from '../feed/notification/model/dto'
import * as body from '../feed/notification/push/testPush.server'

export const sendTestPush = command(endpointSchema, body.sendTestPush)
