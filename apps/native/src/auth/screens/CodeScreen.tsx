import { useEffect, useState } from 'react'
import { Text } from 'react-native'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import type { Refusal } from '../api'
import { ActionButton } from '../ui/ActionButton'
import { AuthPage } from '../ui/AuthPage'
import { Field } from '../ui/Field'
import { useSubmit } from '../ui/useSubmit'

const LENGTH = 8
/** As the web's code step. */
const RESEND_AFTER_S = 60
/** The server answers an expired code as a wrong one, so the screen keeps the time itself. */
const LIFETIME_MS = 10 * 60_000

/** The mailed 8-digit code. The last digit submits, so a code filled in from Mail needs no press. */
export function CodeScreen({
  onBack,
  onResend,
  onSubmit,
  sentAt: firstSentAt,
  subtitle,
  title,
}: {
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
  const colors = useTheme()
  const [code, setCode] = useState('')
  const [sentAt, setSentAt] = useState(() => firstSentAt ?? Date.now())
  const [time, setTime] = useState(Date.now)
  const confirm = useSubmit(async (digits: string) =>
    Date.now() - sentAt > LIFETIME_MS ? { code: 'auth_codeExpired' } : onSubmit(digits),
  )
  const [last, setLast] = useState<'confirm' | 'resend'>('confirm')
  const check = (digits: string) => {
    setLast('confirm')
    void confirm.submit(digits)
  }
  const resend = useSubmit(async () => {
    const refused = await onResend()
    if (refused == null) setSentAt(Date.now())
    return refused
  })

  useEffect(() => {
    const tick = setInterval(() => setTime(Date.now()), 1000)
    return () => clearInterval(tick)
  }, [])

  const type = (text: string) => {
    const digits = text.replace(/\D/g, '').slice(0, LENGTH)
    setCode(digits)
    if (digits.length === LENGTH && digits !== code) check(digits)
  }
  // `time` can be a tick older than `sentAt` right after a resend.
  const wait = Math.min(RESEND_AFTER_S, Math.ceil(RESEND_AFTER_S - (time - sentAt) / 1000))
  // The latest action's refusal, under the code whether or not it names that field.
  const refusal = (last === 'resend' ? resend : confirm).refusal
  // A locked code takes no more tries: only a new one helps, so the resend shows at once.
  const locked = refusal?.code === 'auth_codeLocked'
  return (
    <AuthPage subtitle={subtitle()} title={title()}>
      <Field
        autoFocus
        hint={m.auth_codeLifetime()}
        kind="code"
        label={m.auth_codeLabel()}
        name="code"
        onChangeText={type}
        onSubmit={() => {
          if (code.length === LENGTH) check(code)
        }}
        refusal={refusal == null ? undefined : { ...refusal, field: 'code' }}
        value={code}
      />
      <ActionButton
        busy={confirm.busy}
        disabled={code.length < LENGTH || locked}
        label={m.auth_codeContinue()}
        onPress={() => check(code)}
        testID="submit"
      />
      {wait > 0 && !locked ? (
        <Text
          style={{ color: colors.muted, fontSize: 15, minHeight: 48, textAlign: 'center', textAlignVertical: 'center' }}
        >
          {m.auth_codeResendIn({ time: `${Math.floor(wait / 60)}:${String(wait % 60).padStart(2, '0')}` })}
        </Text>
      ) : (
        <ActionButton
          busy={resend.busy}
          label={m.auth_codeResend()}
          onPress={() => {
            setLast('resend')
            void resend.submit()
          }}
          quiet
          testID="resend"
        />
      )}
      <ActionButton label={m.auth_codeGoBack()} lead={m.auth_codeWrongAddress()} onPress={onBack} quiet testID="back" />
    </AuthPage>
  )
}
