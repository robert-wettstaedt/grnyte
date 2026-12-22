import type { SessionAuth, StoredSession } from '#app/checkSession'

export type Stored = null | { token: string; userId: string }

/** Typed as whatever session the caller's client holds; only these two fields exist. */
export const session = <S extends StoredSession>({ token, userId }: NonNullable<Stored>) =>
  ({ access_token: token, user: { id: userId } }) as S

/** An auth client over one stored session, whose refresh does what the test says. */
export function authClient(stored: Stored, refresh: () => unknown = () => null) {
  const state = { readError: undefined as unknown, refreshes: 0, scope: undefined as string | undefined, stored }
  const auth: SessionAuth<StoredSession> = {
    getSession: async () => ({
      data: { session: state.readError == null && state.stored != null ? session(state.stored) : null },
      error: state.readError ?? null,
    }),
    refreshSession: async () => {
      state.refreshes += 1
      const error = await refresh()
      return { data: { session: null, user: null }, error: error ?? null }
    },
    signOut: async (options) => {
      state.scope = options?.scope
      state.stored = null
      return { error: null }
    },
  }
  return { auth, state }
}
