import { expect, it, vi } from 'vitest'
import type { Answer, Api } from '../../../auth/api'
import { createOlderEvents } from './read'

const AT = Date.UTC(2026, 11, 24, 10)
const QUESTION = { limit: 51, upTo: { createdAt: AT, id: 9 } }
/** An event as the app server answers it. */
const sent = (id: number) => ({ actor: { username: 'tomas' }, actorFk: 2, createdAt: AT - id, id, verb: 'create' })

const reading = (answer: Answer<unknown>, token: string | undefined = 'token') => {
  const api = vi.fn((..._: Parameters<Api>): Promise<never> => Promise.resolve(answer as never))
  return { api, read: createOlderEvents({ api, session: () => Promise.resolve(token) }) }
}

it('asks the server for the events as the signed-in person, and answers the cards a device stores', async () => {
  const { api, read } = reading({ data: { data: [sent(8), sent(7)] }, ok: true })
  const answer = await read(QUESTION)
  expect(api).toHaveBeenCalledWith('read', { body: { args: QUESTION, name: 'listEvents' }, token: 'token' })
  expect(answer).toMatchObject({
    rows: [
      { createdAt: AT - 8, id: 8 },
      { createdAt: AT - 7, id: 7 },
    ],
  })
  const [first] = 'rows' in answer ? answer.rows : []
  expect(JSON.parse(first.card)).toMatchObject({
    actor: { username: 'tomas' },
    actor_fk: 2,
    area: null,
    changes: [],
    created_at: new Date(AT - 8).toISOString(),
    nid: 8,
  })
})

it('says offline when the call got no answer, and failed for anything else', async () => {
  const problem = async (answer: Answer<unknown>, token?: string) => reading(answer, token).read(QUESTION)
  expect(await problem({ ok: false, refusal: { code: 'error_offline_title' } })).toEqual({ problem: 'offline' })
  expect(await problem({ ok: false, refusal: { code: 'auth_unexpectedError' } })).toEqual({ problem: 'failed' })
  expect(await problem({ data: { data: null }, ok: true })).toEqual({ problem: 'failed' })
})

it('fails without a session, and while the key store is locked, without asking', async () => {
  const api = vi.fn((..._: Parameters<Api>): Promise<never> =>
    Promise.resolve({ data: { data: [] }, ok: true } as never),
  )
  expect(await createOlderEvents({ api, session: () => Promise.resolve(undefined) })(QUESTION)).toEqual({
    problem: 'failed',
  })
  expect(await createOlderEvents({ api, session: () => Promise.reject(new Error('locked')) })(QUESTION)).toEqual({
    problem: 'failed',
  })
  expect(api).not.toHaveBeenCalled()
})
