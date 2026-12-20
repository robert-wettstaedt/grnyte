import { resolve } from '$app/paths'
import type * as z from '$lib/components/forms/validation/zod'
import { write } from '$lib/sync/write/write'
import { mutators } from '$lib/sync/zero/mutators'
import type { updateUsernameSchema, userSettingsSchema } from '../model/dto'

export const updateUsername = (values: z.input<typeof updateUsernameSchema>) =>
  write(mutators.users.updateUsername(values), { redirectTo: resolve('/(app)/settings') })

export const updateUserSettings = (values: z.input<typeof userSettingsSchema>) =>
  write(mutators.users.updateSettings(values))
