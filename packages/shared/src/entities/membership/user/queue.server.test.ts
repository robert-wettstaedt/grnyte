import { settingsQueue, type SettingsArgs } from '#entities/membership/user/queue'
import { enqueue } from '#queue/queue'
import { db } from '#queue/queue.harness'
import { describe, expect, it } from 'vitest'

const choose = (args: SettingsArgs) => enqueue(db, 'users.updateSettings', settingsQueue, args, 'account')
const stored = () =>
  db.getAll<Record<string, null | string>>(
    'select auth_user_fk, contact_locale, grading_scale, unit_system from user_settings order by auth_user_fk',
  )

describe('a settings choice on the device', () => {
  it("shows at once on the account's row, and touches only what was chosen", async () => {
    await db.execute(
      `insert into user_settings (id, auth_user_fk, contact_locale, grading_scale, unit_system)
       values ('1', 'account', 'en', 'FB', 'metric'), ('2', 'other', 'en', 'FB', 'metric')`,
    )

    await choose({ contactLocale: 'de' })
    await choose({ unitSystem: null })

    expect(await stored()).toEqual([
      { auth_user_fk: 'account', contact_locale: 'de', grading_scale: 'FB', unit_system: null },
      { auth_user_fk: 'other', contact_locale: 'en', grading_scale: 'FB', unit_system: 'metric' },
    ])
  })

  it('is still queued for an account whose settings have not synced', async () => {
    await choose({ gradingScale: 'V' })

    expect(await stored()).toEqual([])
    expect((await db.getNextCrudTransaction())?.crud).toHaveLength(1)
  })
})
