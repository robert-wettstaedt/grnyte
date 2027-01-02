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
  above,
  action,
  children,
  moves,
  onCancel,
  refusal,
  subtitle,
  title,
}: {
  /** As in `Body`. */
  about?: ReactElement
  /** As in `Body`. */
  above?: ReactElement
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
}) {
  const { check, press, target } = useFormCheck(action, refusal)
  const below = useTitleBelow(title)
  return (
    <>
      <FormBody
        about={about}
        above={above}
        busy={action?.busy ?? false}
        moves={moves}
        subtitle={subtitle}
        target={target}
        title={below}
      >
        <CheckContext value={check}>{children}</CheckContext>
      </FormBody>
      <FormBar
        action={action && { ...action, onPress: press }}
        onCancel={onCancel}
        title={title}
        titleBelow={below != null}
      />
    </>
  )
}
