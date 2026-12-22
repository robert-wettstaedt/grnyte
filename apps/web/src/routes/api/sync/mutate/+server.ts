import { handleSyncMutate } from '$lib/sync/write/syncMutate.server'
import type { RequestHandler } from './$types'

// Native app, first build 0.1.0, posts here with `X-App-Version`.
export const POST: RequestHandler = ({ getClientAddress, request }) =>
  handleSyncMutate(request, undefined, getClientAddress())
