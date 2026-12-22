import type { PushPayload } from '@grnyte/shared/push/payload'
import { sendApns } from './apns.server'
import { sendFcm } from './fcm.server'
import type { DevicePushToken } from './rows.server'

type Sender = (device: DevicePushToken, payload: PushPayload) => Promise<boolean>

const SENDERS: Record<DevicePushToken['transport'], Sender> = { apns: sendApns, fcm: sendFcm }

/** One payload to one app installation; whether its push service accepted it. */
export const sendDevicePush: Sender = (device, payload) => SENDERS[device.transport](device, payload)
