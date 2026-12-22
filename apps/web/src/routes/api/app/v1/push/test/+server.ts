import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { sendDeviceTestPush } from '$lib/entities/feed/notification/push/testPush.server'

export const POST = appEndpoint('push/test', { auth: 'bearer', handler: sendDeviceTestPush })
