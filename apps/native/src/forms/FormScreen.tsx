import type { ReactElement, ReactNode } from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import type { Refusal } from '../auth/api'
import type { Action } from './actions/bar'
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
}) {
  const { check, press, target } = useFormCheck(action, refusal)
  const { fontScale, width } = useWindowDimensions()
  // Android's bar would cut the title: 145 for what keeps its size, 180 for a title and an action that grow with the text.
  const titleBelow = Platform.OS === 'android' && width < 145 + 180 * fontScale
  return (
    <>
      <FormBody
        about={about}
        busy={action?.busy ?? false}
        moves={moves}
        subtitle={subtitle}
        target={target}
        title={titleBelow ? title : undefined}
      >
        <CheckContext value={check}>{children}</CheckContext>
      </FormBody>
      <FormBar
        action={action && { ...action, onPress: press }}
        onCancel={onCancel}
        title={title}
        titleBelow={titleBelow}
      />
    </>
  )
}
