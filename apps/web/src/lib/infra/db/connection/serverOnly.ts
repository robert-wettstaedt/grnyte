import { sql } from 'drizzle-orm'
import {
  bigint,
  bigserial,
  boolean,
  index,
  integer,
  jsonb,
  pgSchema,
  primaryKey,
  smallint,
  pgTable as table,
  text,
  timestamp,
  unique,
  uuid,
  type AnyPgColumn as AnyColumn,
} from 'drizzle-orm/pg-core'
import { authUsers } from 'drizzle-orm/supabase'
import { events, users } from '../schema/schema'

// Tables only the server reads, on the privileged handle: RLS on, no policies, never synced.
// Kept out of `schema.ts` so `generate:zql` never emits them.

/** A mailed re-auth code. One row per (account, session, action, target): a new request replaces it. */
export const reauthChallenges = table(
  'reauth_challenges',
  {
    action: text().notNull(),
    attempts: smallint().notNull().default(0),
    authUserFk: uuid('auth_user_fk')
      .notNull()
      .references((): AnyColumn => authUsers.id, { onDelete: 'cascade' }),
    codeHash: text('code_hash').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    id: uuid().primaryKey().defaultRandom(),
    sessionId: uuid('session_id').notNull(),
    target: text().notNull(),
  },
  (table) => [unique().on(table.authUserFk, table.sessionId, table.action, table.target)],
).enableRLS()

/** A confirmed re-auth, spent by deleting it. `guard_auth_identity` reads the `identity.*` ones. */
export const reauthGrants = table(
  'reauth_grants',
  {
    action: text().notNull(),
    authUserFk: uuid('auth_user_fk')
      .notNull()
      .references((): AnyColumn => authUsers.id, { onDelete: 'cascade' }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    id: uuid().primaryKey().defaultRandom(),
    method: text().notNull(),
    sessionId: uuid('session_id').notNull(),
    target: text().notNull(),
  },
  (table) => [unique().on(table.authUserFk, table.sessionId, table.action, table.target)],
).enableRLS()

/**
 * Short-lived app sign-in state (handoff transactions and codes, Apple re-auth nonces). State and
 * codes are hashed, transaction and proof sealed, so a replicated copy holds nothing usable.
 */
export const appAuthFlows = table(
  'app_auth_flows',
  {
    action: text(),
    authUserFk: uuid('auth_user_fk').references((): AnyColumn => authUsers.id, { onDelete: 'cascade' }),
    claimedAt: timestamp('claimed_at', { withTimezone: true }),
    /** HMAC of the starting IPv4 address or IPv6 /64, for the open-start cap. */
    clientHash: text('client_hash'),
    codeChallenge: text('code_challenge'),
    codeHash: text('code_hash').unique(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    id: uuid().primaryKey().defaultRandom(),
    nonceDigest: text('nonce_digest'),
    proof: text(),
    provider: text().notNull(),
    /** `signin`, `link` or `reauth`. */
    purpose: text().notNull(),
    sessionId: uuid('session_id'),
    /** Kept after the claim, so a replayed provider return is recognised until the sweep. */
    stateHash: text('state_hash').unique(),
    target: text(),
    transaction: text(),
  },
  (table) => [index('app_auth_flows_client_idx').on(table.clientHash, table.claimedAt, table.expiresAt)],
).enableRLS()

/** Auth log. No FK on `auth_user_fk`, so `account_deleted` outlives the account. */
export const authEvents = table(
  'auth_events',
  {
    authUserFk: uuid('auth_user_fk'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    detail: jsonb().$type<Record<string, number | string>>(),
    id: bigint({ mode: 'number' }).primaryKey().generatedAlwaysAsIdentity(),
    kind: text().notNull(),
  },
  (table) => [
    index('auth_events_kind_created_at_idx').on(table.kind, table.createdAt),
    index('auth_events_auth_user_fk_idx').on(table.authUserFk),
  ],
).enableRLS()

/**
 * Whether Apple still forwards mail to the private address it made for the account, from Apple's
 * `email-*` notifications. The address is an HMAC (`labelledKey`), so a replicated copy holds none.
 */
export const appleMailForwarding = table('apple_mail_forwarding', {
  addressHash: text('address_hash').notNull(),
  authUserFk: uuid('auth_user_fk')
    .primaryKey()
    .references((): AnyColumn => authUsers.id, { onDelete: 'cascade' }),
  eventAt: timestamp('event_at', { withTimezone: true }).notNull(),
  forwarding: boolean().notNull(),
}).enableRLS()

/** Fixed-window counters: guessed GoTrue codes per address, re-auth mails and notices per subject. */
export const authCodeAttempts = table(
  'auth_code_attempts',
  {
    kind: text().notNull(),
    subject: text().notNull(),
    tries: smallint().notNull().default(0),
    windowStartedAt: timestamp('window_started_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [primaryKey({ columns: [table.subject, table.kind] })],
).enableRLS()

/**
 * A native app installation's push registration, one row per installation. A replicated copy holds
 * the token in plaintext, as it holds `push_subscriptions` endpoints.
 */
export const devicePushTokens = table(
  'device_push_tokens',
  {
    /** Fixed per build; null off APNs. */
    apnsEnvironment: text('apns_environment', { enum: ['production', 'sandbox'] }),
    appVersion: text('app_version').notNull(),
    authUserFk: uuid('auth_user_fk')
      .notNull()
      .references((): AnyColumn => authUsers.id, { onDelete: 'cascade' }),
    /** The app ID that registered: the APNs topic. */
    bundleId: text('bundle_id').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    /** Made by the app on first launch; never sent back to a client. */
    installationId: uuid('installation_id').notNull().unique(),
    /** Unused by `apns` and `fcm`; room for a transport that encrypts to the device. */
    keys: jsonb(),
    platform: text({ enum: ['android', 'ios'] }).notNull(),
    /** The GoTrue session that registered; the row is dropped once that session is gone. */
    sessionId: uuid('session_id').notNull(),
    token: text().notNull().unique(),
    transport: text({ enum: ['apns', 'fcm'] }).notNull(),
    userFk: integer('user_fk')
      .notNull()
      .references((): AnyColumn => users.id, { onDelete: 'cascade' }),
  },
  (table) => [
    index('device_push_tokens_auth_user_fk_idx').on(table.authUserFk),
    index('device_push_tokens_user_fk_idx').on(table.userFk),
    index('device_push_tokens_session_id_idx').on(table.sessionId),
  ],
).enableRLS()

/** The sync flags' upkeep (CONTEXT.md "feed window"). No API role has USAGE on it, and no publication lists it. */
export const syncInternal = pgSchema('sync_internal')

/**
 * Work for `sync_internal.process_sync_flag_queue()`: a (region, category) pair, an area/block/route, or an event.
 * Writers only insert and the worker claims by deleting. No foreign keys, so a cascading delete never fails here.
 */
export const syncFlagQueue = syncInternal
  .table(
    'sync_flag_queue',
    {
      category: text(),
      eventFk: integer('event_fk'),
      id: bigserial({ mode: 'number' }).primaryKey(),
      objectId: integer('object_id'),
      objectType: text('object_type'),
      queuedAt: timestamp('queued_at', { withTimezone: true }).notNull().defaultNow(),
      /** From `enqueue_region` or a bulk writer: taken after every user key. */
      rebuild: boolean().notNull().default(false),
      regionFk: integer('region_fk').notNull(),
      skips: integer().notNull().default(0),
    },
    (table) => [
      index('sync_flag_queue_pair_idx')
        .on(table.regionFk, table.category)
        .where(sql`category is not null`),
      index('sync_flag_queue_object_idx')
        .on(table.objectType, table.objectId)
        .where(sql`object_type is not null`),
      index('sync_flag_queue_event_idx')
        .on(table.eventFk)
        .where(sql`event_fk is not null`),
    ],
  )
  .enableRLS()

/** The newest event of each area, block and route, by the `scope` rule of `listEvents`. Backs `events.latest`. */
export const latestEvents = syncInternal
  .table(
    'latest_events',
    {
      eventFk: integer('event_fk')
        .notNull()
        .references((): AnyColumn => events.id, { onDelete: 'cascade' }),
      objectId: integer('object_id').notNull(),
      objectType: text('object_type').notNull(),
    },
    (table) => [
      primaryKey({ columns: [table.objectType, table.objectId] }),
      index('latest_events_event_fk_idx').on(table.eventFk),
    ],
  )
  .enableRLS()
