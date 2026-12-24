import { settingsArgs } from '#entities/membership/user/schema'
import * as z from '#forms/zod'
import type { QueueEntry } from '#queue/queue'

export type SettingsArgs = z.input<typeof settingsArgs>

const COLUMN = { contactLocale: 'contact_locale', gradingScale: 'grading_scale', unitSystem: 'unit_system' } as const

/** A settings choice joins the device queue: the account's row shows it at once, and a resend sets the same value. */
export const settingsQueue: QueueEntry<SettingsArgs> = {
  apply: async (tx, args, account) => {
    const value = z.parse(settingsArgs, args)
    for (const key of Object.keys(COLUMN) as (keyof typeof COLUMN)[]) {
      if (value[key] === undefined) continue
      await tx.execute(`update user_settings set ${COLUMN[key]} = ? where auth_user_fk = ?`, [value[key], account])
    }
  },
  reopen: async () => undefined,
}
