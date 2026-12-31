import type { ReactElement, ReactNode } from 'react'
import type { Refusal } from '../auth/api'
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
  indicator,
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
  /** Shown in the bar while waiting in place of the action. */
  indicator?: ReactElement
  /** As in `Body`. */
  moves?: number
  /** Left out on a later step, whose bar carries the system's back button instead. */
  onCancel?: () => void
  /** Shown at the field it names, or in a dialog when no field of the page has that name. */
  refusal?: Refusal
  /** A line above the fields. */
  subtitle?: string
  title: string
  /** Waiting for the row: the form stands disabled and dimmed and the bar carries `indicator`. */
  waiting?: boolean
}) {
  const { check, press, target } = useFormCheck(action, refusal)
  const below = useTitleBelow(title)
  return (
    <>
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
        indicator={indicator}
        onCancel={onCancel}
        title={title}
        titleBelow={below != null}
        waiting={waiting}
      />
    </>
  )
}
