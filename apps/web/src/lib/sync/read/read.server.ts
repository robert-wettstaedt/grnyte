import { getRequestEvent } from '$app/server'
import { requireLiveSession } from '$lib/auth/session/session.server'
import { formError } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import { applyRls } from '$lib/infra/db/connection/db.server'
import { requireAuthed } from '$lib/infra/remote/access/authed.server'
import { getQuery, InputValidationError, isQuery } from '@rocicorp/zero'
import { error } from '@sveltejs/kit'
import { sql } from 'drizzle-orm'
import { dbProvider } from '../write/syncMutate.server'
import { queries } from '../zero/query/queries'
import { takeReadSlot } from './readSlots.server'

/** A registered query run on the app server as the caller, behind its own region filter and row-level security. */
export const readQuerySchema = z.object({ args: z.unknown(), as: z.string(), name: z.string() })

export async function readQuery({ args, as, name }: { args: unknown; as: string; name: string }): Promise<unknown> {
  requireAuthed()
  // shortcut: per instance; Vercel runs several, so the pooler can still see a multiple of READ_SLOTS.
  const release = takeReadSlot()
  // Refused before any checkout, so a burst cannot queue on the pool.
  if (release == null) error(503)
  try {
    return await read(args, as, name)
  } finally {
    release()
  }
}

async function read(args: unknown, as: string, name: string): Promise<unknown> {
  const claims = await requireLiveSession()
  // The cookie is every tab's: a tab still showing the account before a switch must not read as the next one.
  if (as !== claims.sub) error(409)
  const { userPermissions, userRegions } = getRequestEvent().locals
  // Missing means unread, and a definition without memberships filters nothing.
  if (userRegions == null) error(500, formError('error_server_title'))

  const definition = getQuery(queries, name)
  // A namespace or an inherited name is found too.
  if (!isQuery(definition)) error(400)
  const ctx = { authUserId: claims.sub, pageState: { userPermissions, userRegions } }

  try {
    return await dbProvider.transaction(async (tx) => {
      const db = tx.dbTransaction.wrappedTransaction
      await applyRls(db, claims)
      // A definition's `limit` is the caller's to choose, and the pool is ten connections.
      await db.execute(sql`select set_config('statement_timeout', '10s', true)`)
      return tx.run(definition.fn({ args, ctx } as never) as never)
    })
  } catch (e) {
    if (e instanceof InputValidationError) error(400)
    throw e
  }
}
