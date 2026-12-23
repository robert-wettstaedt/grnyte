import type { AppPermission, VerifiedClaims, VerifiedToken } from '$lib/auth/session'
import type { UserRegion } from '$lib/entities/membership/region/model/dto'
import type { InferResultType } from '$lib/infra/db/schema/types'
import type { RegionPermission } from '@grnyte/shared/entities/membership/region/permissions'
import type { Session, SupabaseClient } from '@supabase/supabase-js'

// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
// and what to do when importing types
declare global {
  /** The repository URL from package.json, inlined at build time (see `define` in vite.config.ts).
   *  Every link to the source goes through this, so the URL lives in one place. */
  const __APP_REPO__: string

  namespace App {
    interface Error {
      /** The form field a refusal concerns, for a store form reading a command's `HttpError`. */
      field?: null | string
      message: string
    }
    interface Locals extends SafeSession {
      /** A backend this request needs was unreachable, so `claims`/`user`/`userRegions` are missing
       *  because they could not be read, not because the caller lacks them. */
      backendUnavailable: boolean
      /**
       * The verified token claims, and the only trustworthy identity on this request.
       *
       * There is deliberately no `session` here. `@supabase/ssr` lifts `session.user` straight out
       * of an unsigned cookie, so its `id` and `email` are whatever the client wrote there, and a
       * verified token sitting beside a forged `user` object is the shape of the bug this replaced.
       */
      claims: undefined | VerifiedClaims
      safeGetSession: () => Promise<
        SafeSession & { backendUnavailable: boolean; claims: undefined | VerifiedClaims; verifiedToken?: VerifiedToken }
      >
      supabase: SupabaseClient
      /** The token behind `claims`, for a GoTrue call made as this person (`supabaseAuthServerAs`). */
      verifiedToken?: VerifiedToken
    }

    interface PageData {
      // All optional: these come from the root layout load, so page-level loads
      // (which contribute their own keys) needn't provide them.
      authUserId?: string | undefined
      session?: null | Session | undefined
      supabase?: Locals['supabase']
    }

    interface PageState {
      blocksViewMode?: 'grid' | 'list'
      mapView?: { center: [number, number]; zoom: number }
      /** `?restore` as last written on this entry; null once dropped. */
      restore?: null | string
    }
    type Permission = AppPermission | RegionPermission
    interface SafeSession {
      user:
        | InferResultType<
            'users',
            {
              userSettings: {
                columns: {
                  gradingScale: true
                  notifyAscents: true
                  notifyCommunity: true
                  notifyDirected: true
                  notifyGuidebookEdits: true
                  unitSystem: true
                }
              }
            }
          >
        | undefined
      userPermissions: Permission[] | undefined
      userRegions: UserRegion[]
      userRole: string | undefined
    }
    // interface Platform {}
  }

  // Not in lib.dom: `beforeinstallprompt` is a Chromium extension (Chrome, Edge, Opera, Samsung),
  // never implemented in Safari or Firefox. See $lib/ui/pwa/install.svelte.
  interface BeforeInstallPromptEvent extends Event {
    prompt: () => Promise<{ outcome: 'accepted' | 'dismissed' }>
  }

  interface Window {
    // Applies the persisted theme (class + theme-color meta). Defined by the inline
    // bootstrap in src/app.html so it runs before first paint; called by ThemeSwitch on change.
    __applyTheme?: () => void
    // The stashed install prompt, caught by the inline script in src/app.html because the event
    // beats the client bundle on a server-rendered page. Read by $lib/ui/pwa/install.svelte.
    __installPrompt?: BeforeInstallPromptEvent | null
  }

  interface WindowEventMap {
    beforeinstallprompt: BeforeInstallPromptEvent
  }
}

export {}
