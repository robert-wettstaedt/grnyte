import type { Api } from '../../auth/api'

type Deps = { api: Api; session: () => Promise<string | undefined> }

/** How many guidebook entries a person edited, by their `users.nid`. Only the server knows; `undefined` without an answer. */
export const createContributions =
  ({ api, session }: Deps) =>
  async (userId: number): Promise<number | undefined> => {
    // It throws while the key store is locked.
    const token = await session().catch(() => undefined)
    if (token == null) return undefined
    const answer = await api<{ count: number }>('users/contribution-count', { body: { userId }, token })
    return answer.ok ? answer.data.count : undefined
  }
