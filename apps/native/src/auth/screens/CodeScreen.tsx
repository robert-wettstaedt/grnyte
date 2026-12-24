import { useEffect, useState } from 'react'
import { FormButton } from '../../forms/actions/FormButton'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { TextField } from '../../forms/fields/text/TextField'
import { useFormCheck } from '../../forms/useFormCheck'
import { m } from '../../paraglide/messages'
import type { Refusal } from '../api'
import { AuthPage } from '../ui/AuthPage'
import { useSubmit } from '../ui/useSubmit'

const LENGTH = 8
/** As the web's code step. */
const RESEND_AFTER_S = 60
/** The server answers an expired code as a wrong one, so the screen keeps the time itself. */
const LIFETIME_MS = 10 * 60_000

/** Every refusal of this page stands under the code, whether or not it names that field. */
const atCode = (refusal: Refusal | undefined) => refusal && { ...refusal, field: 'code' }

/** The mailed 8-digit code. The last digit submits, so a code filled in from Mail needs no press. */
export function CodeScreen({
  locked = false,
  onBack,
  onResend,
  onSubmit,
  sentAt: sent,
  subtitle,
  title,
}: {
  /** It takes no more tries: only a new one helps, so no request is sent and the resend shows at once. */
  locked?: boolean
  /** "Wrong address? Go back". */
  onBack: () => void
  onResend: () => Promise<Refusal | undefined>
  onSubmit: (code: string) => Promise<Refusal | undefined>
  /** When the code was mailed, if not just now. */
  sentAt?: number
  /** Called here, as the page is keyed by the language and its parent is not. */
  subtitle: () => string
  title: () => string
}) {
  const [code, setCode] = useState('')
  const [opened] = useState(Date.now)
  const sentAt = sent ?? opened
  const [time, setTime] = useState(Date.now)
  const confirm = useSubmit(async (digits: string) => {
    if (locked) return atCode({ code: 'auth_codeLocked' })
    if (digits.length !== LENGTH) return atCode({ code: 'auth_codeLength8' })
    if (Date.now() - sentAt > LIFETIME_MS) return atCode({ code: 'auth_codeExpired' })
    return atCode(await onSubmit(digits))
  })
  // Deleting back to a code that was already sent does not send it again: each one uses up a try.
  const [tried, setTried] = useState('')
  const [last, setLast] = useState<'confirm' | 'resend'>('confirm')
  const check = (digits: string) => {
    setLast('confirm')
    if (digits.length === LENGTH) setTried(digits)
    void confirm.submit(digits)
  }
  const resend = useSubmit(async () => atCode(await onResend()))

  useEffect(() => {
    const tick = setInterval(() => setTime(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [])

  const type = (text: string) => {
    // A pasted code can hold spaces. The field keeps them: text written back to it would drop keys.
    const digits = text.replace(/\D/g, '')
    setCode(digits)
    if (digits.length === LENGTH && digits !== tried) check(digits)
  }
  // `time` can be a tick older than `sentAt` right after a resend.
  const wait = Math.min(RESEND_AFTER_S, Math.ceil(RESEND_AFTER_S - (time - sentAt) / 1000))
  const waiting = wait > 0 && !locked
  const action = {
    busy: confirm.busy,
    incomplete: code === '',
    label: m.auth_codeContinue(),
    onPress: () => check(code),
  }
  const form = useFormCheck(action, (last === 'resend' ? resend : confirm).refusal)
  return (
    <AuthPage
      form={form}
      links={
        <>
          <FormButton
            busy={resend.busy}
            disabled={waiting}
            label={
              waiting
                ? m.auth_codeResendIn({ time: `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, '0')}` })
                : m.auth_codeResend()
            }
            onPress={() => {
              setLast('resend')
              void resend.submit()
            }}
            quiet
            testID="resend"
          />
          <FormButton
            label={m.auth_codeGoBack()}
            lead={m.auth_codeWrongAddress()}
            onPress={onBack}
            quiet
            testID="back"
          />
        </>
      }
      subtitle={subtitle()}
      title={title()}
    >
      <FieldGroup>
        <TextField
          autoFocus
          hint={m.auth_codeLifetime()}
          kind="code"
          label={m.auth_codeLabel()}
          name="code"
          onChangeText={type}
          onSubmit={form.press}
          placeholder="12345678"
          value={code}
        />
      </FieldGroup>
    </AuthPage>
  )
}
