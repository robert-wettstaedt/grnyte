import type { PushPayload } from '@grnyte/shared/push/payload'
import type { DevicePushToken } from './tokens.server'

type Sender = (device: DevicePushToken, payload: PushPayload) => Promise<boolean>

/** One sender per `transport`. None yet, so no send is accepted until `apns` and `fcm` have theirs. */
const SENDERS: Partial<Record<DevicePushToken['transport'], Sender>> = {}

/** One payload to one app installation; whether its push service accepted it. */
export const sendDevicePush: Sender = async (device, payload) =>
  (await SENDERS[device.transport]?.(device, payload)) ?? false
