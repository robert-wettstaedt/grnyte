/** The `/api/app/v1/` contract: shapes only widen (AGENTS.md); `v1.contract.json` holds them. */
import { IDENTITY_TARGETS, REAUTH_ACTIONS, REAUTH_TARGET_MAX } from '$lib/auth/session'
import * as z from '$lib/components/forms/validation/zod'
import { finalizeImageSchema, finalizeVideoSchema } from '$lib/entities/guidebook/file/model/dto'
import { regionFkSchema } from '$lib/entities/membership/region/model/dto'
import { feedbackReplySchema } from '$lib/entities/moderation/feedback/model/dto'
import { moderationGround, removableKind, removalTargetSchema } from '$lib/entities/moderation/moderation/model/dto'
import { syncHealthSchema } from '$lib/infra/logging/capture/syncHealth'

export interface AppError {
  error: {
    code: string
    field?: string
    message?: string
    minVersion?: string
    params?: Record<string, unknown>
  }
}

export const APP_ERROR_CODES = {
  invalidRequest: 'invalid_request',
  methodNotAllowed: 'method_not_allowed',
  notFound: 'not_found',
  profileRequired: 'profile_required',
  rateLimited: 'auth_rateLimited',
  serviceUnavailable: 'auth_serviceUnavailable',
  sessionEnded: 'auth_sessionEnded',
  unsupportedMediaType: 'unsupported_media_type',
} as const

/** Every answer under the prefix is uncacheable, refusals included. */
export const NO_STORE = { 'cache-control': 'no-store' } as const

export function appError(status: number, error: AppError['error'], headers: Record<string, string> = {}): Response {
  return Response.json({ error } satisfies AppError, { headers: { ...NO_STORE, ...headers }, status })
}

const session = z.object({ access_token: z.string(), expires_at: z.optional(z.number()), refresh_token: z.string() })

/** A GoTrue session as the app receives it: never the user object or a provider token. */
export const appSession = ({ access_token, expires_at, refresh_token }: z.infer<typeof session>) => ({
  access_token,
  expires_at,
  refresh_token,
})

/** `{ next }` plus the session in the app's shape, only when one exists. */
export const withSession = <Next extends string>(
  next: Next,
  held: null | Parameters<typeof appSession>[0] | undefined,
) => ({
  next,
  ...(held == null ? {} : { session: appSession(held) }),
})

const ok = z.object({ ok: z.literal(true) })
/** The web twins' address rule; `email/change` keeps a plain string and checks it in its handler. */
const email = z.email()
const codeEntry = z.object({ code: z.string(), email })
const codeAnswer = z.object({
  next: z.enum(['choosePassword', 'forgotPassword', 'profile']),
  session: z.optional(session),
})
const subject = z.object({
  action: z.enum(REAUTH_ACTIONS),
  target: z.string().check(z.minLength(1), z.maxLength(REAUTH_TARGET_MAX)),
})
const providerState = z.object({ canUnlink: z.boolean(), linked: z.boolean(), relinks: z.boolean() })
const appleToken = z.object({ idToken: z.string(), rawNonce: z.string() })
const regionRef = z.object({ id: z.number(), name: z.string() })
const none = z.object({})
/** 900 characters stay under the 2704 bytes a unique index entry may hold, at three bytes each. */
const pushToken = z.string().check(z.minLength(1), z.maxLength(900))
const moderatedRegion = z.object({ regionFk: z.int().check(z.positive()) })
const fileId = z.object({ id: z.string() })
const optionalNumber = z.optional(z.number())
const optionalString = z.optional(z.string())
const ground = z.enum(moderationGround)
const kind = z.enum(removableKind)
const removedItem = z.object({ kind, name: z.string() })
const removalItem = z.object({
  body: optionalString,
  byline: optionalString,
  home: z.string(),
  image: optionalString,
  parentFk: z.optional(z.nullable(z.number())),
  title: z.string(),
})
const decision = z.object({
  actorName: z.string(),
  createdAt: z.number(),
  ground,
  id: z.number(),
  items: z.array(removedItem),
  objectId: z.string(),
  objectType: kind,
  reason: z.string(),
  regionName: optionalString,
  reversedAt: optionalNumber,
  reversedByName: optionalString,
})
const regionSummary = z.object({
  id: z.number(),
  lastActivityAt: optionalNumber,
  members: z.number(),
  name: z.string(),
  oldestReportAt: optionalNumber,
  openReports: z.number(),
  youngestReportAt: optionalNumber,
})
const regionStats = z.object({
  activityByMonth: z.array(z.object({ count: z.number(), month: z.number() })),
  ascents: z.number(),
  blocks: z.number(),
  blocksWithoutCoordinates: z.number(),
  contributors: z.number(),
  createdAt: z.number(),
  /** Route counts by community grade id. */
  gradeCounts: z.record(z.string(), z.number()),
  lastActivityAt: optionalNumber,
  maxMembers: z.number(),
  members: z.record(z.string(), z.number()),
  name: z.string(),
  pendingInvitations: z.number(),
  photos: z.number(),
  regionFk: z.number(),
  routes: z.number(),
  routesWithoutTopo: z.number(),
  sectors: z.number(),
  ungraded: z.number(),
  videos: z.number(),
})
const reportedObject = z.object({
  grounds: z.array(ground),
  href: z.string(),
  id: z.string(),
  kind,
  name: z.string(),
  newestAt: optionalNumber,
  own: z.boolean(),
  reports: z.array(z.object({ createdAt: z.number(), ground, note: optionalString, reporterName: z.string() })),
})
const feedbackItem = z.object({
  authorName: z.string(),
  body: z.string(),
  createdAt: z.number(),
  id: z.number(),
  kind: z.string(),
  locale: z.string(),
  pathname: z.string(),
  repliedAt: optionalNumber,
  reply: z.string(),
  status: z.string(),
  userAgent: z.string(),
})

export const V1 = {
  'account/delete': { request: z.object({}), response: ok },
  'account/deletion-preview': {
    request: z.object({}),
    response: z.object({ blocks: z.array(regionRef), deletes: z.array(regionRef) }),
  },
  'admin/decisions': { request: none, response: z.object({ decisions: z.array(decision) }) },
  'admin/error-logs': {
    request: none,
    response: z.object({
      groups: z.array(
        z.object({
          count: z.number(),
          error: z.string(),
          lastSeen: z.number(),
          paths: z.array(z.string()),
          source: z.string(),
        }),
      ),
    }),
  },
  'admin/feedback': { request: none, response: z.object({ feedback: z.array(feedbackItem) }) },
  'admin/feedback/reply': {
    request: feedbackReplySchema,
    response: z.object({
      delivered: z.boolean(),
      noRecipient: z.optional(z.boolean()),
      undeliverable: z.optional(z.boolean()),
    }),
  },
  'admin/regions': { request: none, response: z.object({ regions: z.array(regionSummary) }) },
  'admin/sync-health': { request: none, response: syncHealthSchema },
  challenge: {
    request: z.object({}),
    response: z.looseObject({ parameters: z.looseObject({}) }),
  },
  'email/change': { request: z.object({ email: z.string() }), response: ok },
  'email/confirm': {
    request: codeEntry,
    response: z.object({ next: z.enum(['done', 'next']), session: z.optional(session) }),
  },
  'identities/link/apple': { request: appleToken, response: z.object({ linked: z.literal(true) }) },
  'identities/unlink': {
    request: z.object({ provider: z.enum(IDENTITY_TARGETS) }),
    response: z.extend(ok, { othersSignedOut: z.boolean() }),
  },
  'mail-forwarding': {
    request: none,
    response: z.object({ address: z.nullable(z.string()), appleLinked: z.boolean(), id: z.string() }),
  },
  'moderation/region-decisions': {
    request: moderatedRegion,
    response: z.object({ decisions: z.array(decision) }),
  },
  'moderation/removal-preview': {
    request: removalTargetSchema,
    response: z.object({ item: removalItem, names: z.array(z.string()), others: z.number() }),
  },
  'moderation/statement': {
    request: z.object({ decisionId: z.int().check(z.positive()) }),
    response: z.object({
      createdAt: z.number(),
      ground,
      items: z.array(removedItem),
      reason: z.string(),
      reference: z.string(),
      regionName: optionalString,
      reversedAt: optionalNumber,
    }),
  },
  'oauth/apple/native': { request: appleToken, response: z.object({ session }) },
  'oauth/exchange': {
    request: z.object({ code: z.string(), codeVerifier: z.string() }),
    response: z.union([z.object({ session }), z.object({ linked: z.literal(true) })]),
  },
  'oauth/start': {
    request: z.object({
      appId: z.optional(z.string()),
      codeChallenge: z.string(),
      codeChallengeMethod: z.enum(['S256']),
      provider: z.enum(['apple', 'google']),
      purpose: z.enum(['link', 'signin']),
      returnChannel: z.enum(['android', 'ios']),
    }),
    response: z.object({ authorizeUrl: z.string() }),
  },
  'password/change': { request: z.object({ password: z.string() }), response: z.object({ session }) },
  'password/forgot': { request: z.object({ email, proofOfWork: z.string() }), response: ok },
  'password/new': { request: z.object({ password: z.string() }), response: ok },
  'password/reset/confirm': { request: codeEntry, response: codeAnswer },
  profile: { request: z.object({ gradingScale: z.enum(['FB', 'V']), username: z.string() }), response: ok },
  // The push routes: no released build calls them yet; the first one with push registration is their first.
  'push/register': {
    request: z.object({
      apnsEnvironment: z.optional(z.enum(['production', 'sandbox'])),
      appVersion: z.string().check(z.minLength(1), z.maxLength(32)),
      bundleId: z.string(),
      installationId: z.uuid(),
      platform: z.enum(['android', 'ios']),
      token: pushToken,
      transport: z.enum(['apns', 'fcm']),
    }),
    response: ok,
  },
  'push/test': { request: z.object({ installationId: z.uuid() }), response: z.object({ delivered: z.boolean() }) },
  'push/unregister': { request: z.object({ token: z.optional(pushToken) }), response: ok },
  /** A registered query with no copy on the device, run as the caller. */
  read: { request: z.object({ args: z.unknown(), name: z.string() }), response: z.object({ data: z.unknown() }) },
  'reauth/apple/confirm': {
    request: z.object({ authorizationCode: z.optional(z.string()), flowId: z.string(), idToken: z.string() }),
    response: z.object({ confirmed: z.literal(true) }),
  },
  'reauth/apple/start': { request: subject, response: z.object({ flowId: z.string(), nonce: z.string() }) },
  'reauth/confirm': {
    request: z.object({ ...subject.shape, code: z.string().check(z.maxLength(12)) }),
    response: z.object({ confirmed: z.literal(true) }),
  },
  'reauth/request': { request: subject, response: z.object({ expiresAt: z.number(), sentAt: z.number() }) },
  'reauth/status': { request: subject, response: z.object({ confirmed: z.boolean() }) },
  'regions/delete': { request: z.object({ name: z.string(), regionFk: z.number() }), response: ok },
  'regions/deletion-preview': {
    request: regionFkSchema,
    response: z.object({ ascents: z.number(), members: z.number() }),
  },
  'regions/invitations': {
    request: regionFkSchema,
    response: z.object({
      invitations: z.array(
        z.object({
          email: z.string(),
          id: z.number(),
          invitedBy: optionalString,
          lastDeliveredAt: optionalNumber,
          lastSentAt: optionalNumber,
        }),
      ),
    }),
  },
  'regions/invitations/accept': {
    request: z.object({ token: z.uuid() }),
    response: z.object({ regionFk: z.number(), regionName: z.string() }),
  },
  'regions/invitations/mine': {
    request: none,
    response: z.object({
      invitations: z.array(z.object({ id: z.number(), invitedBy: optionalString, regionName: z.string() })),
    }),
  },
  'regions/stats': { request: regionFkSchema, response: regionStats },
  'regions/tag-usage': { request: regionFkSchema, response: z.object({ usage: z.record(z.string(), z.number()) }) },
  'regions/transfer': { request: z.object({ regionFk: z.number(), userFk: z.number() }), response: ok },
  'reports/preview': { request: removalTargetSchema, response: z.extend(removalItem, { href: z.string() }) },
  'reports/region': { request: moderatedRegion, response: z.object({ reports: z.array(reportedObject) }) },
  sessions: {
    request: none,
    response: z.object({
      devices: z.array(
        z.object({ activeAt: z.number(), current: z.boolean(), id: z.string(), signedInAt: z.number() }),
      ),
    }),
  },
  'sessions/sign-out': { request: z.object({ id: z.uuid() }), response: ok },
  'sessions/sign-out-others': { request: z.object({}), response: ok },
  'sign-in-methods': {
    request: z.object({}),
    response: z.object({
      configured: z.array(z.string()),
      hasPassword: z.boolean(),
      providers: z.object({ apple: providerState, google: providerState }),
    }),
  },
  'signin/unconfirmed': {
    // As the web sign-in form: a trimmed address, not a validated one.
    request: z.object({ email: z.string().check(z.trim(), z.minLength(1)), password: z.string() }),
    response: z.union([
      z.object({ confirm: z.string(), resendToken: z.string() }),
      z.object({ alreadyConfirmed: z.literal(true) }),
    ]),
  },
  signup: {
    request: z.object({ email, password: z.string(), proofOfWork: z.string() }),
    response: z.extend(ok, { resendToken: z.string() }),
  },
  'signup/confirm': { request: codeEntry, response: codeAnswer },
  'signup/resend': {
    request: z.object({ email, proofOfWork: z.string(), resendToken: z.optional(z.string()) }),
    response: ok,
  },
  'uploads/image': { request: finalizeImageSchema, response: fileId },
  'uploads/video': { request: finalizeVideoSchema, response: fileId },
  'uploads/video/start': {
    request: none,
    response: z.object({ expiration: z.number(), signature: z.string(), token: z.string(), videoId: z.string() }),
  },
  // No released build calls it yet; the first one with a profile page is its first.
  'users/contribution-count': { request: z.object({ userId: z.number() }), response: z.object({ count: z.number() }) },
}

/** Answers outside the widen-only rule: every app build handles them from its first release. */
export const V1_FIXED_ERRORS = {
  api_version_retired: z.object({ error: z.object({ code: z.literal('api_version_retired') }) }),
  app_update_required: z.object({
    error: z.object({ code: z.literal('app_update_required'), minVersion: z.string() }),
  }),
  refused_for_security: z.object({
    error: z.object({ code: z.literal('refused_for_security'), message: z.string() }),
  }),
}
