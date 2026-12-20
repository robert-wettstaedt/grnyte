// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { command, form, query } from '$app/server'
import * as body from '$lib/auth/session/session.server'

export const signOut = form(body.signOutSchema, body.signOut)

/** Ends every other session of the account. No re-authentication: GoTrue lets any live session do this. */
export const signOutOthers = command(body.signOutOthers)

export const signedInDevices = query(body.signedInDevices)

export const signOutDevice = command(body.signOutDeviceSchema, body.signOutDevice)
