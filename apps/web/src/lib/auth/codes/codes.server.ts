import { clearCodeTries, takeCodeTry, type CodeKind } from '$lib/auth/codes/codeAttempts.server'
import { gotrueRefusal } from '$lib/auth/codes/mail.server'
import { supabaseAuthServer } from '$lib/auth/session/authServer.server'
import { formError } from '$lib/components/forms/validation/schemas'
import { refuseCommand } from '$lib/infra/remote/access/authed.server'
import type { EmailOtpType } from '@supabase/supabase-js'
import type { RequestEvent } from '@sveltejs/kit'

/**
 * Verifies a mailed GoTrue code on grnyte's path: each try is counted per address before GoTrue
 * sees it (`kinds`), and a correct code clears those counts.
 */
export async function verifyCode(
  event: Pick<RequestEvent, 'getClientAddress'>,
  { code, email, kinds, type }: { code: string; email: string; kinds: CodeKind[]; type: EmailOtpType },
) {
  if (!(await takeCodeTry(email, kinds))) refuseCommand(formError('auth_codeLocked'), 'code')
  const { data, error } = await supabaseAuthServer(event).verifyOtp({ email, token: code, type })
  if (error != null) {
    // GoTrue answers a wrong and an expired code alike.
    refuseCommand(
      error.code === 'otp_expired' ? formError('auth_codeWrong') : await gotrueRefusal(error, 'verify'),
      'code',
    )
  }
  await clearCodeTries(email, kinds)
  return data
}
