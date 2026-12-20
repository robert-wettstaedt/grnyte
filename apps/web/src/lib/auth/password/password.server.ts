import { getRequestEvent } from '$app/server'
import { isFreshCodeSession } from '$lib/auth'
import { addEmailIdentity } from '$lib/auth/methods/methods.server'
import { checkPassword } from '$lib/auth/password/passwordPolicy.server'
import { voidReauth } from '$lib/auth/reauth/reauth.server'
import { gotrueRefusal } from '$lib/auth/server/mail.server'
import { callerAuthServer } from '$lib/auth/server/session.server'
import { formError } from '$lib/components/forms/validation/schemas'
import { refuseCommand } from '$lib/infra/remote/authed.server'
import { error } from '@sveltejs/kit'

/** The new password after a reset or a contested confirmation; every other session of the account ends. */
export async function setNewPassword({ password }: { password: string }) {
  const { locals } = getRequestEvent()
  if (locals.claims == null) error(401, formError('auth_notSignedIn'))
  // A grant would need the current password; a code just verified on this session stands in for it.
  if (!isFreshCodeSession(locals.claims)) refuseCommand(formError('auth_codeExpired'))
  if ((await checkPassword(password)) === 'breached') refuseCommand(formError('auth_passwordBreached'), 'password')

  const auth = callerAuthServer()
  const { error: updateError } = await auth.updateUser({ password })
  if (updateError != null) refuseCommand(await gotrueRefusal(updateError, 'user'), 'password')
  await addEmailIdentity(locals.claims.sub)
  await voidReauth(locals.claims.sub)
  await auth.signOut({ scope: 'others' })
  return { done: true }
}
