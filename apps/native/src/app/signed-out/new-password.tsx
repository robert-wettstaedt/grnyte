import { useEffect } from 'react'
import { NewPasswordScreen } from '../../auth/screens/NewPasswordScreen'
import { useFlow } from '../../auth/signedOut/useFlow'

export default function NewPassword() {
  const {
    flows,
    follow,
    held: { choose },
    locale,
    setHeld,
    toSignIn,
  } = useFlow('new-password')
  // Its session is a confirmed reset: it must not stay open for a later link once the page is left.
  useEffect(() => () => setHeld((held) => ({ ...held, choose: undefined })), [setHeld])
  if (choose == null) return null
  return (
    <NewPasswordScreen
      key={locale}
      onSignIn={toSignIn}
      onSubmit={(password) => follow(() => flows.choosePassword(choose.session, password))}
      reset={choose.reset}
    />
  )
}
