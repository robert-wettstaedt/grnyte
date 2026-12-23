import { useEffect, useState } from 'react'
import { auth } from './native'

/** The session's token as it is renewed, from the `stored` one on, which may have expired. */
export function useToken(stored: string | undefined): string | undefined {
  const [token, setToken] = useState(stored)
  useEffect(() => {
    const { data } = auth.onAuthStateChange((_event, session) => {
      if (session != null) setToken(session.access_token)
    })
    return () => data.subscription.unsubscribe()
  }, [])
  return token
}
