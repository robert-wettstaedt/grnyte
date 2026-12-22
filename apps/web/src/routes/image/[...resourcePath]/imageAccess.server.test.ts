// @vitest-environment node
/**
 * The `media/image-access` scenarios, as requests through the auth hooks into `/image`: the web's
 * cookie session and the app's Bearer get the same answer, and a Bearer is judged alone. Real database.
 */
import {
  createThrowawayUser,
  dropThrowawayUser,
  reachable,
  seedRegion,
  sql,
  type SeedUser,
} from '$lib/infra/db/connection/testDb'
import { authGuard, supabase } from '$lib/infra/hooks/auth.server'
import { newSession, sessionToken, signAccessToken } from '$lib/infra/remote/harness/testHarness'
import { createServerClient } from '@supabase/ssr'
import { isHttpError, type RequestEvent } from '@sveltejs/kit'
import { SignJWT } from 'jose'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { GET } from './+server'

const fetchOriginal = vi.hoisted(() => vi.fn())
const fetchThumbnail = vi.hoisted(() => vi.fn())
vi.mock('$lib/infra/media/images/provider.server', () => ({
  getImageProvider: () => ({ fetchOriginal, fetchThumbnail }),
}))

// The web session is whatever token the cookie client hands back; the hook still verifies it for real.
const webSession = vi.hoisted(() => vi.fn())
vi.mock('@supabase/ssr', () => ({ createServerClient: vi.fn(() => ({ auth: { getSession: webSession } })) }))
// The CI env's Supabase URL is a placeholder, which the real factory refuses.
vi.mock('@supabase/supabase-js', () => ({ createClient: () => ({ auth: {} }) }))

const privatePath = '/__image_access__/private.jpg'
const publicPath = '/__image_access__/public.jpg'

let member: SeedUser
let outsider: SeedUser
let regionId = 0
let memberToken = ''
let outsiderToken = ''

beforeAll(async () => {
  if (!reachable) return
  const seeded = await seedRegion('__image_access_region__')
  member = seeded.user
  regionId = seeded.regionId
  outsider = await createThrowawayUser('image_access')
  memberToken = await sessionToken(member.authId, member.email)
  outsiderToken = await sessionToken(outsider.authId, outsider.email)

  const [area] = await sql<{ id: number }[]>`
    insert into public.areas (name, type, region_fk, created_by)
    values ('__image_access_area__', 'area', ${regionId}, ${member.userId}) returning id`
  await sql`
    insert into public.files (id, region_fk, path, area_fk, visibility, created_by) values
      ('imageaccessprivate00000001', ${regionId}, ${privatePath}, ${area.id}, 'private', ${member.userId}),
      ('imageaccesspublic000000001', ${regionId}, ${publicPath}, ${area.id}, 'public', ${member.userId})`
})

afterAll(async () => {
  if (reachable) {
    await sql`delete from public.files where region_fk = ${regionId}`
    await sql`delete from public.areas where region_fk = ${regionId}`
    await sql`delete from public.region_members where region_fk = ${regionId}`
    await sql`delete from public.regions where id = ${regionId}`
    await dropThrowawayUser(outsider)
  }
  await sql.end()
})

beforeEach(() => {
  vi.mocked(createServerClient).mockClear()
  const payload = (kind: string) => async () => ({
    data: new TextEncoder().encode(kind),
    headers: new Headers({ 'Content-Type': 'image/webp' }),
    status: 200,
    statusText: 'OK',
  })
  fetchOriginal.mockReset().mockImplementation(payload('original'))
  fetchThumbnail.mockReset().mockImplementation(payload('derivative'))
})

interface Caller {
  /** The whole `Authorization` header. */
  authorization?: string
  /** The access token of the web's cookie session. */
  web?: string
}

/** One image request through both auth hooks; answers the status and which bytes were served. */
async function fetchImage(path: string, { authorization, web }: Caller = {}) {
  webSession.mockResolvedValue({ data: { session: web == null ? null : { access_token: web } }, error: null })
  const url = new URL(`https://grnyte.rocks/image${path}`)
  const request = new Request(url, { headers: authorization == null ? {} : { authorization } })
  const event = {
    cookies: { getAll: () => [], set: vi.fn() },
    isRemoteRequest: false,
    locals: {},
    params: { resourcePath: path.slice(1) },
    request,
    setHeaders: vi.fn(),
    url,
  } as unknown as RequestEvent
  const serve = (resolved: RequestEvent) => GET(resolved as never)
  try {
    const response = await supabase({
      event,
      resolve: (one) => authGuard({ event: one, resolve: serve }),
    })
    return { served: await response.text(), status: response.status }
  } catch (thrown) {
    if (!isHttpError(thrown)) throw thrown
    return { served: undefined, status: thrown.status }
  }
}

const bearer = (token: string): Caller => ({ authorization: `Bearer ${token}` })

describe.skipIf(!reachable)('image access', () => {
  describe('a member of the image region', () => {
    it('is served a private photo in the app, with its Bearer token', async () => {
      expect(await fetchImage(privatePath, bearer(memberToken))).toEqual({ served: 'original', status: 200 })
    })

    it('gets the same answer on the web and in the app', async () => {
      const web = await fetchImage(privatePath, { web: memberToken })
      expect(web).toEqual({ served: 'original', status: 200 })
      expect(await fetchImage(privatePath, bearer(memberToken))).toEqual(web)
    })
  })

  describe('a Bearer token', () => {
    it('of a session that was signed out serves no private image', async () => {
      const sessionId = await newSession(member.authId)
      const token = await signAccessToken(member.authId, member.email, sessionId)
      expect((await fetchImage(privatePath, bearer(token))).status).toBe(200)

      await sql`delete from auth.sessions where id = ${sessionId}`
      expect((await fetchImage(privatePath, bearer(token))).status).toBe(404)
    })

    it('that expired serves no private image', async () => {
      const expired = await new SignJWT({ role: 'authenticated', session_id: await newSession(member.authId) })
        .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
        .setAudience('authenticated')
        .setSubject(member.authId)
        .setExpirationTime(Math.floor(Date.now() / 1000) - 600)
        .sign(new TextEncoder().encode(process.env.SUPABASE_JWT_SECRET))
      expect((await fetchImage(privatePath, bearer(expired))).status).toBe(404)
    })

    it.each(['Bearer not-a-token', 'Bearer', 'bearer a b'])(
      'that is invalid (%s) beside a valid session cookie is answered as if no one were signed in',
      async (authorization) => {
        expect((await fetchImage(privatePath, { authorization, web: memberToken })).status).toBe(404)
        expect(await fetchImage(publicPath, { authorization, web: memberToken })).toEqual({
          served: 'derivative',
          status: 200,
        })
        expect(createServerClient).not.toHaveBeenCalled()
      },
    )

    it("is judged alone: an outsider's token beside a member's cookie serves no private image", async () => {
      expect((await fetchImage(privatePath, { ...bearer(outsiderToken), web: memberToken })).status).toBe(404)
    })
  })

  describe('someone who cannot read the region', () => {
    it('without an account gets a public photo as the smaller re-encoded version', async () => {
      expect(await fetchImage(publicPath)).toEqual({ served: 'derivative', status: 200 })
      expect(fetchThumbnail).toHaveBeenCalledWith(publicPath, expect.objectContaining({ width: 1024 }))
      expect(fetchOriginal).not.toHaveBeenCalled()
    })

    it('signed in but not a member is not served a private photo, on the web or in the app', async () => {
      expect((await fetchImage(privatePath, { web: outsiderToken })).status).toBe(404)
      expect((await fetchImage(privatePath, bearer(outsiderToken))).status).toBe(404)
    })

    it('signed in but not a member gets a public photo re-encoded, in the app as on the web', async () => {
      const web = await fetchImage(publicPath, { web: outsiderToken })
      expect(web).toEqual({ served: 'derivative', status: 200 })
      expect(await fetchImage(publicPath, bearer(outsiderToken))).toEqual(web)
    })
  })

  it('answers not found for a path no image matches, to a member too', async () => {
    expect((await fetchImage('/__image_access__/missing.jpg', bearer(memberToken))).status).toBe(404)
    expect((await fetchImage('/__image_access__/missing.jpg')).status).toBe(404)
  })

  it('keeps the cookie session for a request without an Authorization header', async () => {
    await fetchImage(privatePath, { web: memberToken })
    expect(createServerClient).toHaveBeenCalledTimes(1)
  })
})
