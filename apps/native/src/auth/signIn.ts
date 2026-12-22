export type SignInResult = 'failed' | 'finishInWebApp' | 'signedIn' | 'wrongCredentials'

interface PasswordAuth {
  signInWithPassword(credentials: { email: string; password: string }): Promise<{ error: null | { code?: string } }>
}

/** The password in NFC, then once as entered if that form is refused: an account may hold either. */
export async function signIn(auth: PasswordAuth, email: string, password: string): Promise<SignInResult> {
  const nfc = password.normalize('NFC')
  const forms = nfc === password ? [nfc] : [nfc, password]
  let result: SignInResult = 'failed'
  for (const form of forms) {
    result = await attempt(auth, email, form)
    if (result !== 'wrongCredentials') break
  }
  return result
}

async function attempt(auth: PasswordAuth, email: string, password: string): Promise<SignInResult> {
  const { error } = await auth.signInWithPassword({ email, password }).catch(() => ({ error: {} as { code?: string } }))
  if (error == null) return 'signedIn'
  if (error.code === 'invalid_credentials') return 'wrongCredentials'
  return error.code === 'email_not_confirmed' ? 'finishInWebApp' : 'failed'
}
