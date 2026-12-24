import { useEffect } from 'react'
import { CodeScreen } from '../../auth/screens/CodeScreen'
import type { Page } from '../../auth/signedOut/next'
import { useFlow } from '../../auth/signedOut/useFlow'
import { m } from '../../paraglide/messages'

const SUBTITLES: Partial<Record<Page, (params: { email: string }) => string>> = {
  forgot: m.auth_codeSentToIfAccount,
  'sign-in': m.auth_codeSentToSignIn,
}

export default function Code() {
  const {
    back,
    flows,
    follow,
    held: { code },
    locale,
    setHeld,
  } = useFlow('code')
  // The system's back runs none of the flow's code, and a code left behind would keep this page open for a link.
  useEffect(() => () => setHeld((held) => ({ ...held, code: undefined })), [setHeld])
  if (code == null) return null
  return (
    <CodeScreen
      key={locale}
      locked={code.locked}
      onBack={back}
      onResend={async () => {
        const answer = await flows.resend(code)
        if (!answer.ok) return answer.refusal
        setHeld((held) => ({ ...held, code: held.code && { ...held.code, locked: false, sentAt: Date.now() } }))
        return undefined
      }}
      onSubmit={async (digits) => {
        const refused = await follow(() => flows.confirm(code, digits))
        if (refused?.code === 'auth_codeLocked') {
          setHeld((held) => ({ ...held, code: held.code && { ...held.code, locked: true } }))
        }
        return refused
      }}
      sentAt={code.sentAt}
      subtitle={() => (SUBTITLES[code.from] ?? m.auth_codeSentTo)({ email: code.email })}
      title={code.from === 'sign-in' ? m.auth_confirmEmailTitle : m.auth_codeTitle}
    />
  )
}
