import { formError } from '$lib/components/forms/validation/schemas'
import { refuseCommand } from '$lib/infra/remote/access/authed.server'

/** The one answer for every failed OAuth step, whatever the cause. */
export const refuseOAuthFailed = (): never => refuseCommand(formError('auth_oauthFailedBody'))
