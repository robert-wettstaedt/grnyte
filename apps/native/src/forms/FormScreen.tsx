import type { ReactNode } from 'react'
import type { Refusal } from '../auth/api'
import type { Action } from './actions/bar'
import { FormBar } from './actions/FormBar'
import { CheckContext } from './fields/check/CheckContext'
import { FormBody } from './FormBody'
import { useFormCheck } from './useFormCheck'

/** A form in the `(modals)` group, or one step of it: the platform's top bar over a group of fields. */
export function FormScreen({
  action,
  children,
  onCancel,
  refusal,
  subtitle,
  title,
}: {
  action: Action
  /** Fields from `fields/`. */
  children: ReactNode
  /** Left out on a later step, whose bar carries the system's back button instead. */
  onCancel?: () => void
  /** Shown at the field it names, or in a dialog when no field of the page has that name. */
  refusal?: Refusal
  subtitle?: string
  title: string
}) {
  const { check, press } = useFormCheck(action, refusal)
  return (
    <>
      <FormBody busy={action.busy ?? false} subtitle={subtitle} title={title}>
        <CheckContext value={check}>{children}</CheckContext>
      </FormBody>
      <FormBar action={{ ...action, onPress: press }} onCancel={onCancel} title={title} />
    </>
  )
}
