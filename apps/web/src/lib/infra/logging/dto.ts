import * as z from '$lib/components/forms/validation/zod'
import { MAX_ERROR_LENGTH } from './capture/stringify'

const MAX_NAVIGATOR_BYTES = 4096

export const clientErrorSchema = z.object({
  error: z.string().check(z.maxLength(MAX_ERROR_LENGTH)),
  // Refused rather than truncated: a cut JSON blob is no longer JSON.
  navigator: z.optional(
    z.json().check(z.refine((v) => new TextEncoder().encode(JSON.stringify(v)).length <= MAX_NAVIGATOR_BYTES)),
  ),
  pathname: z.optional(z.string().check(z.maxLength(2048))),
})

/** One distinct error, however many times it has happened. */
export interface ErrorLogGroup {
  count: number
  error: string
  /** Millis, so the caller can format it against `Date.now()`. */
  lastSeen: number
  paths: string[]
  source: string
}

/** The error ingest, as the DSN `https://<key>@<origin>/1` names it. The key is public: every build ships it. */
export const ERROR_INGEST = { key: 'grnyte', path: '/api/1/envelope/' } as const
