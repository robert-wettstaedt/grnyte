import { building } from '$app/environment'
import { APP_ERROR_CODES, appError } from '$lib/auth/app/contract/v1'
import { isAppApi, isSyncMutate } from '$lib/infra/hooks/auth.server'
import type { Handle } from '@sveltejs/kit'

export const RATE_LIMIT = {
  max: 500, // requests per IP per window
  windowMs: 15 * 60 * 1000,
}

interface RateLimitStore {
  [key: string]: {
    count: number
    resetTime: number
  }
}

const store: RateLimitStore = {}

/** Counts one request against `key` (an IP, or `acct:<id>`) and says whether it is over `limit`. */
export function spend(key: string, limit: { max: number; windowMs: number } = RATE_LIMIT) {
  const now = Date.now()
  for (const stale in store) {
    if (store[stale].resetTime < now) {
      delete store[stale]
    }
  }
  store[key] ??= { count: 0, resetTime: now + limit.windowMs }
  store[key].count++
  return {
    over: store[key].count > limit.max,
    remaining: Math.max(0, limit.max - store[key].count),
    reset: Math.ceil((store[key].resetTime - now) / 1000),
  }
}

export const rateLimit: Handle = async ({ event, resolve }) => {
  // The write route counts per verified account itself, so a long upload is not cut off here.
  if (building || isSyncMutate(event)) {
    return resolve(event)
  }

  const { over, remaining, reset } = spend(event.getClientAddress())

  event.setHeaders({
    'X-RateLimit-Limit': RATE_LIMIT.max.toString(),
    'X-RateLimit-Remaining': remaining.toString(),
    'X-RateLimit-Reset': reset.toString(),
  })

  if (over) {
    // The app reads every refusal as JSON; matched on `request.url`, which a remote call cannot rewrite.
    if (isAppApi(event)) {
      return appError(429, { code: APP_ERROR_CODES.rateLimited }, { 'Retry-After': reset.toString() })
    }
    return new Response('Too Many Requests', {
      headers: {
        'Retry-After': reset.toString(),
      },
      status: 429,
    })
  }

  return resolve(event)
}
