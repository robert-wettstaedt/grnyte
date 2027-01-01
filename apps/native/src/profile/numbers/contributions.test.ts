import { expect, it } from 'vitest'
import type { Answer, Api } from '../../auth/api'
import { createContributions } from './contributions'

const setup = (answer: Answer<{ count: number }>, token: string | undefined = 'bearer-1') => {
  const calls: unknown[] = []
  const api = (async (path: string, options: unknown) => {
    calls.push([path, options])
    return answer
  }) as Api
  return { calls, count: createContributions({ api, session: async () => token }) }
}

it('asks with the person’s number and the session’s token', async () => {
  const { calls, count } = setup({ data: { count: 1100 }, ok: true })

  expect(await count(7)).toBe(1100)
  expect(calls).toEqual([['users/contribution-count', { body: { userId: 7 }, token: 'bearer-1' }]])
})

it('answers nothing when the server refuses or cannot be reached', async () => {
  const { count } = setup({ ok: false, refusal: { code: 'error_offline_title' } })

  expect(await count(7)).toBeUndefined()
})

it('asks nothing without a session', async () => {
  const calls: unknown[] = []
  const api = (async (path: string) => {
    calls.push(path)
    return { data: { count: 1 }, ok: true }
  }) as Api

  expect(await createContributions({ api, session: async () => undefined })(7)).toBeUndefined()
  expect(calls).toEqual([])
})

it('answers nothing when the session cannot be read, as while the key store is locked', async () => {
  const api = (async () => ({ data: { count: 1 }, ok: true })) as Api
  const session = () => Promise.reject(new Error('locked'))

  expect(await createContributions({ api, session })(7)).toBeUndefined()
})
