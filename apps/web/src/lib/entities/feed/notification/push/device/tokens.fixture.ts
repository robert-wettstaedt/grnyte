import { db } from '$lib/infra/db/connection/db.server'
import { devicePushTokens } from '$lib/infra/db/connection/serverOnly'
import type { SeedUser } from '$lib/infra/db/connection/testDb'
import { eq, sql } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'

type Transport = Pick<typeof devicePushTokens.$inferInsert, 'apnsEnvironment' | 'platform' | 'token' | 'transport'>

const insert = (user: SeedUser, transport: Transport, sessionId: string) =>
  db
    .insert(devicePushTokens)
    .values({
      apnsEnvironment: transport.apnsEnvironment,
      appVersion: '1.0.0',
      authUserFk: user.authId,
      bundleId: 'rocks.grnyte',
      installationId: randomUUID(),
      platform: transport.platform,
      sessionId,
      token: transport.token,
      transport: transport.transport,
      userFk: user.userId,
    })
    .returning()

/** A stored app registration of `user`, on an installation and a live session of its own. */
export async function storeDevice(user: SeedUser, transport: Transport) {
  const sessionId = randomUUID()
  // The session first: the cron of another test file deletes a row that has none.
  await db.execute(
    sql`insert into auth.sessions (id, user_id, created_at) values (${sessionId}::uuid, ${user.authId}::uuid, now())`,
  )
  const [row] = await insert(user, transport, sessionId)
  return row
}

/** {@link storeDevice} without its session, as after a sign-out. Any cron run deletes it. */
export async function storeEndedDevice(user: SeedUser, transport: Transport) {
  const [row] = await insert(user, transport, randomUUID())
  return row
}

export const storedDevice = (id: number) => db.select().from(devicePushTokens).where(eq(devicePushTokens.id, id))
