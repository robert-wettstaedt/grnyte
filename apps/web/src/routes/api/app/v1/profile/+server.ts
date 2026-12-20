import { appEndpoint, checkValue } from '$lib/auth/app/endpoint.server'
import { usernameSchema } from '$lib/components/forms/validation/schemas'
import { completeProfile } from '../../../../(landing)/auth/profile/profile.server'

export const POST = appEndpoint('profile', {
  auth: 'bearer',
  handler: async ({ gradingScale, username }) => {
    await completeProfile({ gradingScale, username: await checkValue(usernameSchema, username, 'username') })
    return { ok: true as const }
  },
  profile: 'optional',
})
