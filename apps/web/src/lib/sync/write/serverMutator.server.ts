import type { VerifiedClaims } from '$lib/auth/session'
import type { Conflict } from '$lib/components/forms/seed/was'
import { formError } from '$lib/components/forms/validation/schemas'
import type { UserRegion } from '$lib/entities/membership/region/model/dto'
import { applyRls, db, PINNED_SEARCH_PATH } from '$lib/infra/db/connection/db.server'
import { ApplicationError, defineMutatorWithType, type Transaction } from '@rocicorp/zero'
import type { DrizzleTransaction } from '@rocicorp/zero/server/adapters/drizzle'
import { isHttpError, isValidationError } from '@sveltejs/kit'
import { sql } from 'drizzle-orm'
import type { Schema } from '../zero/zql-schema'

/** What a refusal says beside its message: the field it concerns (null for the whole form), or its status,
 *  and for a conflict who changed each conflicting field and when. */
export type RefusalDetails = { conflicts?: Conflict[]; field?: null | string; status?: number }

export type ServerMutatorContext = {
  /** Runs after Zero's transaction commits, and only if this mutation succeeded. */
  afterCommit: (task: () => Promise<void>) => void
  claims: VerifiedClaims
  user: NonNullable<App.SafeSession['user']>
  userPermissions: App.Locals['userPermissions']
  userRegions: UserRegion[]
}

type Tx = DrizzleTransaction<typeof db>

export const defineServerMutator = defineMutatorWithType<Schema, ServerMutatorContext, Tx>()

export const refuseWithField = (message: string, field?: string, conflicts?: Conflict[]): never => {
  const details: RefusalDetails = conflicts == null ? { field: field ?? null } : { conflicts, field: field ?? null }
  throw new ApplicationError(message, { details })
}

/** Runs `write` on Zero's transaction as the caller, after Zero's own bookkeeping (which needs the
 *  login role) and with Kit's `error()` and `invalid()` turned into the error Zero reports. */
export function asCaller<T>(tx: Transaction<Schema, Tx>, ctx: ServerMutatorContext, write: (db: Tx) => Promise<T>) {
  return run(tx, (db) => applyRls(db, ctx.claims), write)
}

/** Runs `write` on Zero's transaction as the login role, for the writes `pinnedTx` made before: the
 *  same role, now committing with the mutation. `write` must still name its permission gate. */
export function asPrivileged<T>(tx: Transaction<Schema, Tx>, write: (db: Tx) => Promise<T>) {
  return run(tx, (db) => db.execute(sql`select set_config('search_path', ${PINNED_SEARCH_PATH}, true)`), write)
}

/** Kit's `error()` (with its status and any `field`) or `invalid()` (its first issue, no status); else undefined. */
export function kitRefusal(e: unknown): undefined | { field?: string; message: string; status?: number } {
  if (isHttpError(e)) {
    const { field, message } = e.body as { field?: string; message: string }
    return { field, message, status: e.status }
  }
  if (isValidationError(e)) {
    // Kit types the guard as ActionFailure; `invalid()` actually throws one carrying `issues`.
    const [issue] = (e as unknown as { issues: { message: string; path?: (number | string)[] }[] }).issues
    return { field: issue.path?.[0] == null ? undefined : String(issue.path[0]), message: issue.message }
  }
  return undefined
}

async function run<T>(tx: Transaction<Schema, Tx>, setup: (db: Tx) => Promise<unknown>, write: (db: Tx) => Promise<T>) {
  if (tx.location !== 'server') {
    throw new Error('server mutator ran on the client')
  }
  const db = tx.dbTransaction.wrappedTransaction

  try {
    await setup(db)
    const result = await write(db)
    // Back to the login role: Zero records the result in its own table after this, which `app_writer` may not write.
    await db.execute(sql`select set_config('role', 'none', true)`)
    return result
  } catch (e) {
    const refusal = kitRefusal(e)
    if (refusal?.status != null) {
      throw new ApplicationError(refusal.message, { details: { status: refusal.status } satisfies RefusalDetails })
    }
    if (refusal != null) {
      throw new ApplicationError(refusal.message, {
        details: { field: refusal.field ?? null } satisfies RefusalDetails,
      })
    }
    if (e instanceof ApplicationError) {
      throw e
    }
    // Zero sends any other error's text to the client, and a Postgres one can quote row values.
    console.error('[mutate] mutator failed', e)
    throw new ApplicationError(formError('error_server_title'))
  }
}
