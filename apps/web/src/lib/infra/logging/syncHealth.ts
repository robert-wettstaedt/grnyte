import * as z from '$lib/components/forms/validation/zod'

const count = z.optional(z.nullable(z.number()))

/** The body `deployment/powersync/health.mjs` serves; only `status` and `reasons` when unreachable or unauthorized. */
export const syncHealthSchema = z.object({
  errorCount: z.optional(z.number()),
  lagBytes: count,
  lastCheckpoint: z.optional(z.nullable(z.string())),
  // Open: the sidecar deploys apart from the app, and a reason this build does not know still carries a verdict.
  reasons: z.array(z.string()),
  safeWalSize: count,
  status: z.enum(['healthy', 'unhealthy', 'unreachable']),
  version: z.optional(z.nullable(z.string())),
  walStatus: z.optional(z.nullable(z.string())),
})

export type SyncHealth = z.infer<typeof syncHealthSchema>
