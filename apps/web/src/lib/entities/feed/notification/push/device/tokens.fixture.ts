import { db } from '$lib/infra/db/connection/db.server'
import { devicePushTokens } from '$lib/infra/db/connection/serverOnly'
import type { SeedUser } from '$lib/infra/db/connection/testDb'
import { eq } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'

type Transport = Pick<typeof devicePushTokens.$inferInsert, 'apnsEnvironment' | 'platform' | 'token' | 'transport'>

/** A stored app registration of `user`, on an installation and a session of its own. */
export async function storeDevice(user: SeedUser, transport: Transport) {
  const [row] = await db
    .insert(devicePushTokens)
    .values({
      apnsEnvironment: transport.apnsEnvironment,
      appVersion: '1.0.0',
      authUserFk: user.authId,
      bundleId: 'rocks.grnyte',
      installationId: randomUUID(),
      platform: transport.platform,
      sessionId: randomUUID(),
      token: transport.token,
      transport: transport.transport,
      userFk: user.userId,
    })
    .returning()
  return row
}

export const storedDevice = (id: number) => db.select().from(devicePushTokens).where(eq(devicePushTokens.id, id))
