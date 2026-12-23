import { SAFE_PROTOCOLS } from '@grnyte/shared/markdown/remark-safe-urls'

/** Our own pages; without one configured, a name that never resolves. */
export const ORIGIN = process.env.EXPO_PUBLIC_API_ORIGIN ?? 'https://grnyte.invalid'

/** The pages a reference in a text leads to; the app's paths are the PWA's. */
const IN_APP = /^\/(areas|blocks|routes|users)\/\d+$/

export type LinkTarget = { path: string } | { url: string }

/**
 * Where a link in a text leads: a page of the app, another app, or nowhere. The text is somebody else's, so this
 * checks again what `remarkSafeUrls` let through, and answers the URL as parsed rather than as written.
 */
export function linkTarget(url: string, origin: string): LinkTarget | undefined {
  // Nothing to scroll to: the app's text has no anchors.
  if (url.startsWith('#')) return undefined
  let parsed: URL
  try {
    parsed = new URL(url, origin)
  } catch {
    return undefined
  }
  if (parsed.origin === origin && IN_APP.test(parsed.pathname)) return { path: parsed.pathname }
  return SAFE_PROTOCOLS.has(parsed.protocol) ? { url: parsed.href } : undefined
}
