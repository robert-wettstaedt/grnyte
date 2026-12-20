import { PUBLIC_SUPABASE_PUBLISHABLE_KEY, PUBLIC_SUPABASE_URL } from '$env/static/public'
import { start } from '$lib/ui/connectivity/engine'
import { createBrowserClient } from '@supabase/ssr'
import type { LayoutLoad } from './$types'

// The authenticated app renders client-side only: the sync is browser-only. ssr=false also guarantees this
// load runs on the client every time the (app) group is entered (e.g. from the SSR'd landing page), which is
// why the sync starts here rather than in a root load whose client-run timing is unreliable.
export const ssr = false

export const load = (async ({ depends, fetch }) => {
  // Re-runs on `supabase:auth` invalidation, so login and logout restart the sync.
  depends('supabase:auth')

  // Called per run and that is fine: `createBrowserClient` returns one cached client per document
  // unless `isSingleton` says otherwise, so this cannot stack up auto-refresh timers.
  const supabase = createBrowserClient(PUBLIC_SUPABASE_URL, PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    global: { fetch },
  })

  const {
    data: { session: stored },
  } = await supabase.auth.getSession()

  // Sets up the build's sync engine before any (app) page reads it. It may answer the session the screens are to keep,
  // and it never answers while the tab leaves for another account.
  const session = (await start(stored, supabase)) ?? stored

  return {
    authUserId: session?.user.id,
    session,
    supabase,
  }
}) satisfies LayoutLoad
