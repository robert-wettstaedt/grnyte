import { appEndpoint } from '$lib/auth/app/endpoint.server'
import { PROOF_OF_WORK_FIELD } from '$lib/components/forms/bot/botCheck'
import { refuseCommand } from '$lib/infra/remote/access/authed.server'
import { resendSignupCode } from '../../../../../(landing)/auth/(tabs)/signup/signup.server'

export const POST = appEndpoint('signup/resend', {
  auth: 'none',
  handler: async ({ email, proofOfWork, resendToken }) => {
    await resendSignupCode({ email, [PROOF_OF_WORK_FIELD]: proofOfWork, resendToken }, refuseCommand)
    return { ok: true as const }
  },
})
