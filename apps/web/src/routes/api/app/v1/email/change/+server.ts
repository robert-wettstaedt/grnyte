import { appEndpoint, checkValue } from '$lib/auth/app/endpoint.server'
import { formError } from '$lib/components/forms/validation/schemas'
import * as z from '$lib/components/forms/validation/zod'
import { refuseCommand } from '$lib/infra/remote/access/authed.server'
import { changeEmail } from '../../../../../(app)/settings/account.server'

/** A taken address answers as a free one. */
export const POST = appEndpoint('email/change', {
  auth: 'bearer',
  handler: async ({ email }) => {
    await changeEmail(await checkValue(z.email({ error: formError('form_required') }), email, 'email'), refuseCommand)
    return { ok: true as const }
  },
})
