import type { ReactElement, ReactNode } from 'react'
import type { Refusal } from '../auth/api'
import { LoadingScreen } from '../loading/screen/LoadingScreen'
import { useDelayedTrue } from '../loading/waiting/useDelayedTrue'
import { WaitingIndicator } from '../loading/waiting/WaitingIndicator'
import { useTitleBelow, type Action } from './actions/bar'
import { FormBar } from './actions/FormBar'
import { CheckContext } from './fields/check/CheckContext'
import { FormBody } from './FormBody'
import { useFormCheck } from './useFormCheck'

/** A form in the `(modals)` group, or one step of it: the platform's top bar over a group of fields. */
export function FormScreen({
  about,
  action,
  children,
  moves,
  onCancel,
  refusal,
  subtitle,
  title,
  waiting,
}: {
  /** As in `Body`. */
  about?: ReactElement
  /** Left out on a page that only says something. */
  action?: Action
  /** Fields from `fields/`. */
  children: ReactNode
  /** As in `Body`. */
  moves?: number
  /** Left out on a later step, whose bar carries the system's back button instead. */
  onCancel?: () => void
  /** Shown at the field it names, or in a dialog when no field of the page has that name. */
  refusal?: Refusal
  /** A line above the fields. */
  subtitle?: string
  title: string
  /** Waiting for the row: the form stands disabled and dimmed, and the bar carries the delayed indicator. */
  waiting?: boolean
}) {
  const { check, press, target } = useFormCheck(action, refusal)
  const below = useTitleBelow(title)
  const indicator = useDelayedTrue(waiting === true, 500)
  const slow = useDelayedTrue(waiting === true, 10_000)
  return (
    <LoadingScreen shown={indicator}>
      <FormBody
        about={about}
        busy={(action?.busy ?? false) || waiting === true}
        moves={moves}
        subtitle={subtitle}
        target={target}
        title={below}
        waiting={waiting}
      >
        <CheckContext value={check}>{children}</CheckContext>
      </FormBody>
      <FormBar
        action={waiting ? undefined : action && { ...action, onPress: press }}
        indicator={waiting ? <WaitingIndicator slow={slow} visible={indicator} /> : undefined}
        onCancel={onCancel}
        title={title}
        titleBelow={below != null}
        waiting={waiting}
      />
    </LoadingScreen>
  )
}
