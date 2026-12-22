import type { PushPayload } from '@grnyte/shared/push/payload'
import { sendApns } from './apns.server'
import { sendFcm } from './fcm.server'
import type { DevicePushToken } from './tokens.server'

type Sender = (device: DevicePushToken, payload: PushPayload) => Promise<boolean>

/** One sender per `transport`. A transport without one accepts no send. */
const SENDERS: Partial<Record<DevicePushToken['transport'], Sender>> = { apns: sendApns, fcm: sendFcm }

/** One payload to one app installation; whether its push service accepted it. */
export const sendDevicePush: Sender = async (device, payload) =>
  (await SENDERS[device.transport]?.(device, payload)) ?? false
